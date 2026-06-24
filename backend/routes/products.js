import { Router } from "express";
import { authMiddleware } from "../middleware/auth.js";
import {
  getProducts,
  getProductById,
  getPriceHistory,
  getPriceComparison,
  getSavingsOpportunities,
  getPriceChangeEvents,
  getProductGroups,
  recategorizeProducts,
} from "../controllers/productController.js";

const router = Router();

router.get("/", getProducts);
router.get("/groups", getProductGroups);
router.get("/savings", getSavingsOpportunities);
router.get("/changes", getPriceChangeEvents);
router.get("/recategorize", authMiddleware, recategorizeProducts);
router.get("/:id", getProductById);
router.get("/:id/history", getPriceHistory);
router.get("/:id/comparison", getPriceComparison);

export default router;
