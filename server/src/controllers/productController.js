import mongoose from "mongoose";
import { AssociationRule } from "../models/AssociationRule.js";
import { Category } from "../models/Category.js";
import { Product } from "../models/Product.js";

function slugify(str) {
  return String(str).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export async function listProducts(req, res) {
  try {
    const {
      search = "",
      category = "",
      sort = "popular",
      minPrice,
      maxPrice,
      availableOnly,
      withBundlesOnly,
      featured,
      trending,
      page = 1,
      limit = 24,
    } = req.query;

    const filter = {};
    if (search.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { stockCode: rx }, { categoryName: rx }];
    }
    if (category && category !== "All") {
      filter.categoryName = category;
    }
    if (minPrice !== undefined && minPrice !== "") {
      filter.price = { ...filter.price, $gte: Number(minPrice) };
    }
    if (maxPrice !== undefined && maxPrice !== "") {
      filter.price = { ...filter.price, $lte: Number(maxPrice) };
    }
    if (availableOnly === "true") {
      filter.isAvailable = true;
      filter.stock = { $gt: 0 };
    }
    if (featured === "true") filter.isFeatured = true;
    if (trending === "true") filter.isTrending = true;

    if (withBundlesOnly === "true") {
      const rules = await AssociationRule.find({}, "antecedentCodes").lean();
      const codes = [...new Set(rules.flatMap((r) => r.antecedentCodes || []))];
      filter.stockCode = { $in: codes };
    }

    const sortMap = {
      popular: { popularityRank: 1, transactionCount: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      revenue: { historicalRevenue: -1 },
      newest: { createdAt: -1 },
    };
    const sortQuery = sortMap[sort] || sortMap.popular;

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter).sort(sortQuery).skip(skip).limit(limitNum).lean(),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function listCategories(_req, res) {
  try {
    const categories = await Category.find({ isActive: true }).sort({ productCount: -1, name: 1 }).lean();
    res.json({ categories });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function createCategory(req, res) {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: "Category name is required." });
    const slug = slugify(name);
    const cat = await Category.create({ name: name.trim(), slug, description: description || "" });
    res.status(201).json({ category: cat });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function getProductById(req, res) {
  try {
    const { id } = req.params;
    let product = null;
    if (mongoose.Types.ObjectId.isValid(id)) {
      product = await Product.findById(id).lean();
    }
    if (!product) {
      product = await Product.findOne({ stockCode: String(id).toUpperCase() }).lean();
    }
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }
    res.json({ product });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function createProduct(req, res) {
  try {
    const { stockCode, name, description, price, categoryName, stock, isAvailable, isFeatured, imageUrl } = req.body;
    if (!stockCode || !name || price === undefined) {
      return res.status(400).json({ message: "stockCode, name, and price are required." });
    }
    const catName = (categoryName || "General Merchandise").trim();
    const cat = await Category.findOneAndUpdate(
      { slug: slugify(catName) },
      { name: catName, slug: slugify(catName), isActive: true },
      { upsert: true, new: true }
    );
    const product = await Product.create({
      stockCode: stockCode.trim().toUpperCase(),
      name: name.trim(),
      description: description || `${name.trim()} — ${catName}`,
      price: Number(price),
      category: cat._id,
      categoryName: cat.name,
      stock: Number(stock ?? 100),
      isAvailable: isAvailable !== false,
      isFeatured: Boolean(isFeatured),
      imageUrl: imageUrl || "",
    });
    await Category.updateOne({ _id: cat._id }, { $inc: { productCount: 1 } });
    res.status(201).json({ product });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function updateProduct(req, res) {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    if (updates.categoryName) {
      const catName = updates.categoryName.trim();
      const cat = await Category.findOneAndUpdate(
        { slug: slugify(catName) },
        { name: catName, slug: slugify(catName), isActive: true },
        { upsert: true, new: true }
      );
      updates.category = cat._id;
      updates.categoryName = cat.name;
    }
    const product = await Product.findByIdAndUpdate(id, updates, { new: true });
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json({ product });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function deleteProduct(req, res) {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json({ message: "Product deleted." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

export async function uploadProductImageHandler(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Image file is required." });
    }
    const imageUrl = `/uploads/products/${req.file.filename}`;
    const product = await Product.findByIdAndUpdate(req.params.id, { imageUrl }, { new: true });
    if (!product) return res.status(404).json({ message: "Product not found." });
    res.json({ product, imageUrl });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}
