import { Router } from "express";
import Store from "../models/Store.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { active } = req.query;
    const filter = {};
    if (active === "true") filter.isActive = true;

    const stores = await Store.find(filter)
      .sort({ name: 1 })
      .select({ name: 1, displayName: 1, logoUrl: 1, color: 1, isActive: 1 });

    res.json({ stores });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;

