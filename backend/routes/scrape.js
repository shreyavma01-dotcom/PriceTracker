import { Router } from "express";
import { triggerScrape, getLogs } from "../controllers/scrapeController.js";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();

router.use(authMiddleware);

router.post("/", triggerScrape);
router.get("/logs", getLogs);

export default router;
