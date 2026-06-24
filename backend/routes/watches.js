import { Router } from "express";
import PriceWatch from "../models/PriceWatch.js";
import Product from "../models/Products.js";
import { authMiddleware } from "../middleware/auth.js";

const router = Router();

router.use(authMiddleware);

router.post("/", async (req, res) => {
  try {
    const { productId, targetPrice, email } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ error: "Product not found" });

    const watch = await PriceWatch.create({ productId, targetPrice, email });
    res.json({ watch, message: `We'll alert you when price drops to ₹${targetPrice}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/:productId", async (req, res) => {
  try {
    const watches = await PriceWatch.find({ productId: req.params.productId, isActive: true }).lean();
    res.json({ watches });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await PriceWatch.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: "Price alert removed" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
