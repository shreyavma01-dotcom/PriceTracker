import { Router } from "express";
import {
  getProducts,
  getProductById,
  getPriceHistory,
  getSavingsOpportunities,
  getPriceChangeEvents,
  getLiveComparison,
  getSimilarProducts,
  cleanFalseMatches,
} from "../controllers/productController.js";

const router = Router();

router.get("/", getProducts);
router.get("/savings", getSavingsOpportunities);
router.get("/changes", getPriceChangeEvents);
router.get("/:id", getProductById);
router.get("/:id/history", getPriceHistory);
router.get("/:id/compare", getLiveComparison);
router.get("/:id/similar", getSimilarProducts);
router.post("/clean-false-matches", cleanFalseMatches);

export default router;
