import { Router } from "express";
import CanonicalProduct from "../models/CanonicalProduct.js";

const router = Router();

router.post("/", async (req, res) => {
  try {
    const { productId } = req.body;
    const product = await CanonicalProduct.findById(productId);
    if (!product) return res.status(404).json({ error: "Product not found" });
    res.json({ message: "Product found" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:productId", async (req, res) => {
  try {
    res.json({ watches: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    res.json({ message: "Price alert removed" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
