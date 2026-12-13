import express from "express";
import {
  cancelOrder,
  createOrder,
  getOrderById,
  listOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { requireAdmin, requireAuth } from "../middleware/auth.js";

const router = express.Router();

router.use(requireAuth);
router.post("/", createOrder);
router.get("/", listOrders);
router.get("/:id", getOrderById);
router.put("/:id/status", requireAdmin, updateOrderStatus);
router.post("/:id/cancel", cancelOrder);

export default router;
