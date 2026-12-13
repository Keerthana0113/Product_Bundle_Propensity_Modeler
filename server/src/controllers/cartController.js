import { Cart } from "../models/Cart.js";
import { CartItem } from "../models/CartItem.js";
import { Product } from "../models/Product.js";

async function buildCartResponse(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [], bundleDiscountPct: 5 });
  }
  const items = await CartItem.find({ cart: cart._id }).populate("product").lean();
  const validItems = items.filter((i) => i.product);

  let subtotal = 0;
  let bundleSubtotal = 0;
  let totalQuantity = 0;

  for (const item of validItems) {
    const line = Number(item.product.price) * Number(item.quantity);
    subtotal += line;
    totalQuantity += Number(item.quantity);
    if (item.isBundleSelection || item.fromBundleRuleId) {
      bundleSubtotal += line;
    }
  }

  // Apply bundle discount when 2+ bundle-linked items are in cart
  const bundleItemCount = validItems.filter((i) => i.isBundleSelection || i.fromBundleRuleId).length;
  const discountPct = bundleItemCount >= 2 ? cart.bundleDiscountPct || 5 : 0;
  const discount = Number(((bundleSubtotal * discountPct) / 100).toFixed(2));
  const total = Number(Math.max(0, subtotal - discount).toFixed(2));

  return {
    cartId: cart._id,
    items: validItems.map((i) => ({
      _id: i._id,
      product: i.product,
      quantity: i.quantity,
      unitPrice: i.product.price,
      lineTotal: Number((i.product.price * i.quantity).toFixed(2)),
      fromBundleRuleId: i.fromBundleRuleId,
      isBundleSelection: i.isBundleSelection,
    })),
    totalQuantity,
    subtotal: Number(subtotal.toFixed(2)),
    bundleDiscountPct: discountPct,
    discount,
    total,
  };
}

export async function getCart(req, res) {
  try {
    const data = await buildCartResponse(req.user._id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function addToCart(req, res) {
  try {
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [], bundleDiscountPct: 5 });
    }

    const incoming = Array.isArray(req.body.items)
      ? req.body.items
      : [
          {
            productId: req.body.productId,
            quantity: req.body.quantity || 1,
            fromBundleRuleId: req.body.fromBundleRuleId || null,
            isBundleSelection: Boolean(req.body.isBundleSelection),
          },
        ];

    for (const entry of incoming) {
      if (!entry.productId) continue;
      const product = await Product.findById(entry.productId);
      if (!product || !product.isAvailable) continue;

      const qty = Math.max(1, Number(entry.quantity || 1));
      let existing = await CartItem.findOne({ cart: cart._id, product: product._id });
      if (existing) {
        existing.quantity += qty;
        existing.unitPrice = product.price;
        if (entry.fromBundleRuleId) existing.fromBundleRuleId = entry.fromBundleRuleId;
        if (entry.isBundleSelection) existing.isBundleSelection = true;
        await existing.save();
      } else {
        const created = await CartItem.create({
          cart: cart._id,
          product: product._id,
          quantity: qty,
          unitPrice: product.price,
          fromBundleRuleId: entry.fromBundleRuleId || null,
          isBundleSelection: Boolean(entry.isBundleSelection),
        });
        cart.items.push(created._id);
      }
    }
    await cart.save();
    const data = await buildCartResponse(req.user._id);
    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function updateCartItem(req, res) {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: "Cart not found." });

    const item = await CartItem.findOne({ _id: itemId, cart: cart._id });
    if (!item) return res.status(404).json({ message: "Cart item not found." });

    const newQty = Number(quantity);
    if (newQty <= 0) {
      await CartItem.deleteOne({ _id: item._id });
      cart.items = cart.items.filter((id) => String(id) !== String(item._id));
      await cart.save();
    } else {
      item.quantity = newQty;
      await item.save();
    }
    const data = await buildCartResponse(req.user._id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function removeCartItem(req, res) {
  try {
    const { itemId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: "Cart not found." });

    await CartItem.deleteOne({ _id: itemId, cart: cart._id });
    cart.items = cart.items.filter((id) => String(id) !== String(itemId));
    await cart.save();

    const data = await buildCartResponse(req.user._id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function clearCart(req, res) {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (cart) {
      await CartItem.deleteMany({ cart: cart._id });
      cart.items = [];
      await cart.save();
    }
    const data = await buildCartResponse(req.user._id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}
