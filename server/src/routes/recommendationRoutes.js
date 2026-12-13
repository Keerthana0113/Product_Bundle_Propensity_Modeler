import express from "express";
import {
  getFeaturedBundles,
  getProductRecommendations,
  getRecommendationExplanation,
} from "../controllers/recommendationController.js";

const router = express.Router();

router.get("/featured-bundles", getFeaturedBundles);
router.get("/:productId", getProductRecommendations);
router.get("/:productId/explanation", getRecommendationExplanation);

export default router;
