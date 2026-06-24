import mongoose from "mongoose";

const priceHistorySchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  storeName: { type: String, enum: ["amazon", "flipkart", "croma"], required: true },
  oldPrice: { type: Number },
  newPrice: { type: Number, required: true },
  changeAmount: { type: Number },
  changePercentage: { type: Number },
  changeType: { type: String, enum: ["increase", "decrease", "unchanged"] },
  sourceUrl: { type: String, default: "" },
  detectedAt: { type: Date, default: Date.now },
});

priceHistorySchema.index({ productId: 1, detectedAt: -1 });
priceHistorySchema.index({ storeName: 1, detectedAt: -1 });
priceHistorySchema.index({ changeType: 1 });
priceHistorySchema.index({ changeAmount: 1 });

export default mongoose.model("PriceHistory", priceHistorySchema);
