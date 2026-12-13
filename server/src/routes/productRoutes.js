import express from "express";
import {
  createCategory,
  createProduct,
  deleteProduct,
  getProductById,
  listCategories,
  listProducts,
  updateProduct,
  uploadProductImageHandler,
} from "../controllers/productController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";
import { uploadProductImage } from "../middleware/upload.js";

const router = express.Router();

router.get("/categories", listCategories);
router.post("/categories", requireAuth, requireAdmin, createCategory);
router.get("/", listProducts);
router.get("/:id", getProductById);
router.post("/", requireAuth, requireAdmin, createProduct);
router.put("/:id", requireAuth, requireAdmin, updateProduct);
router.delete("/:id", requireAuth, requireAdmin, deleteProduct);
router.post(
  "/:id/image",
  requireAuth,
  requireAdmin,
  uploadProductImage.single("image"),
  uploadProductImageHandler
);

export default router;
