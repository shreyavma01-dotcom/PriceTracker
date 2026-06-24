import { Router } from "express";
import { getReports, getTrends, getCrossStoreSavingsReport } from "../controllers/reportController.js";

const router = Router();

router.get("/", getReports);
router.get("/trends", getTrends);
router.get("/cross-store-savings", getCrossStoreSavingsReport);

export default router;
