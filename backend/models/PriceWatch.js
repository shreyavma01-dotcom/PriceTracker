import mongoose from "mongoose";

const priceWatchSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  targetPrice: { type: Number, required: true },
  email: { type: String, default: "" },
  isActive: { type: Boolean, default: true },
  triggeredAt: { type: Date },
}, { timestamps: true });

priceWatchSchema.index({ productId: 1 });
priceWatchSchema.index({ isActive: 1 });

export default mongoose.model("PriceWatch", priceWatchSchema);
