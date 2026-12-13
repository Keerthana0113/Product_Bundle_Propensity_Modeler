import { Cart } from "../models/Cart.js";
import { CartItem } from "../models/CartItem.js";
import { ORDER_STATUS_LIST, Order } from "../models/Order.js";
import { OrderItem } from "../models/OrderItem.js";
import { Product } from "../models/Product.js";

function generateOrderNumber() {
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `ORD-${Date.now().toString().slice(-6)}-${rand}`;
}

export async function createOrder(req, res) {
  try {
    const { shippingAddress, paymentMethod = "Cash on Delivery", directItems = null } = req.body;
    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.city ||
      !shippingAddress.postalCode ||
      !shippingAddress.country
    ) {
      return res.status(400).json({ message: "Complete shipping address is required." });
    }

    let lineSource = [];
    let cart = null;

    if (Array.isArray(directItems) && directItems.length > 0) {
      for (const entry of directItems) {
        const prod = await Product.findById(entry.productId);
        if (!prod || !prod.isAvailable) continue;
        lineSource.push({
          product: prod,
          quantity: Math.max(1, Number(entry.quantity || 1)),
          fromBundleRuleId: entry.fromBundleRuleId || null,
          isBundleSelection: Boolean(entry.isBundleSelection),
        });
      }
    } else {
      cart = await Cart.findOne({ user: req.user._id });
      if (!cart) {
        return res.status(400).json({ message: "Your cart is empty." });
      }
      const cartItems = await CartItem.find({ cart: cart._id }).populate("product");
      lineSource = cartItems
        .filter((ci) => ci.product)
        .map((ci) => ({
          product: ci.product,
          quantity: ci.quantity,
          fromBundleRuleId: ci.fromBundleRuleId,
          isBundleSelection: ci.isBundleSelection,
        }));
    }

    if (lineSource.length === 0) {
      return res.status(400).json({ message: "No valid products to order." });
    }

    let subtotal = 0;
    let bundleSubtotal = 0;
    for (const row of lineSource) {
      const line = Number(row.product.price) * Number(row.quantity);
      subtotal += line;
      if (row.isBundleSelection || row.fromBundleRuleId) {
        bundleSubtotal += line;
      }
    }
    const bundleItemsCount = lineSource.filter((r) => r.isBundleSelection || r.fromBundleRuleId).length;
    const discountPct = bundleItemsCount >= 2 ? 5 : 0;
    const discount = Number(((bundleSubtotal * discountPct) / 100).toFixed(2));
    const totalAmount = Number(Math.max(0, subtotal - discount).toFixed(2));

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      shippingAddress,
      paymentMethod: paymentMethod === "Demo Card Payment" ? "Demo Card Payment" : "Cash on Delivery",
      paymentNote:
        paymentMethod === "Demo Card Payment"
          ? "Demo payment simulation only — no real card transaction was processed."
          : "Cash on Delivery selected.",
      subtotal: Number(subtotal.toFixed(2)),
      discount,
      totalAmount,
      status: "Order Placed",
      statusHistory: [{ status: "Order Placed", note: "Order placed by customer" }],
    });

    const createdItemIds = [];
    for (const row of lineSource) {
      const lineTotal = Number((row.product.price * row.quantity).toFixed(2));
      const oi = await OrderItem.create({
        order: order._id,
        product: row.product._id,
        stockCode: row.product.stockCode,
        productName: row.product.name,
        quantity: row.quantity,
        unitPrice: row.product.price,
        lineTotal,
        fromBundleRuleId: row.fromBundleRuleId,
      });
      createdItemIds.push(oi._id);
      await Product.updateOne(
        { _id: row.product._id },
        { $inc: { stock: -Math.min(row.quantity, row.product.stock) } }
      );
    }

    order.items = createdItemIds;
    await order.save();

    if (cart) {
      await CartItem.deleteMany({ cart: cart._id });
      cart.items = [];
      await cart.save();
    }

    const populated = await Order.findById(order._id)
      .populate({ path: "items", populate: { path: "product" } })
      .populate("user", "name email")
      .lean();

    res.status(201).json({ order: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function listOrders(req, res) {
  try {
    const query =
      req.user.role === "admin" && req.query.scope !== "mine" ? {} : { user: req.user._id };
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .populate({ path: "items", populate: { path: "product" } })
      .populate("user", "name email")
      .lean();
    res.json({ orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function getOrderById(req, res) {
  try {
    const order = await Order.findById(req.params.id)
      .populate({ path: "items", populate: { path: "product" } })
      .populate("user", "name email phone")
      .lean();
    if (!order) return res.status(404).json({ message: "Order not found." });

    if (req.user.role !== "admin" && String(order.user?._id || order.user) !== String(req.user._id)) {
      return res.status(403).json({ message: "Not authorized to view this order." });
    }
    res.json({ order, statusFlow: ORDER_STATUS_LIST });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function updateOrderStatus(req, res) {
  try {
    const { status, note = "" } = req.body;
    if (!ORDER_STATUS_LIST.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Allowed: ${ORDER_STATUS_LIST.join(", ")}` });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });

    order.status = status;
    order.statusHistory.push({
      status,
      note: note || `Status updated to ${status} by admin`,
      updatedAt: new Date(),
    });
    await order.save();

    const populated = await Order.findById(order._id)
      .populate({ path: "items", populate: { path: "product" } })
      .populate("user", "name email")
      .lean();
    res.json({ order: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function cancelOrder(req, res) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found." });

    if (req.user.role !== "admin" && String(order.user) !== String(req.user._id)) {
      return res.status(403).json({ message: "Not authorized to cancel this order." });
    }
    const cancellable = ["Order Placed", "Confirmed", "Processing"];
    if (!cancellable.includes(order.status)) {
      return res.status(400).json({ message: `Orders in status '${order.status}' can no longer be cancelled.` });
    }

    order.status = "Cancelled";
    order.statusHistory.push({
      status: "Cancelled",
      note: req.body?.reason || "Cancelled by customer",
      updatedAt: new Date(),
    });
    await order.save();

    const populated = await Order.findById(order._id)
      .populate({ path: "items", populate: { path: "product" } })
      .populate("user", "name email")
      .lean();
    res.json({ order: populated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}
