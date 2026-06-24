import mongoose from "mongoose";

const storeSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, enum: ["amazon", "flipkart", "croma"] },
  displayName: { type: String, required: true },
  baseUrl: { type: String, required: true },
  logoUrl: { type: String, default: "" },
  color: { type: String, default: "#666" },
  isActive: { type: Boolean, default: true },
  scrapeConfig: {
    searchUrl: { type: String, default: "" },
    productUrl: { type: String, default: "" },
    searchSelector: { type: String, default: "" },
    productSelector: { type: String, default: "" },
  },
  lastScraped: { type: Date },
}, { timestamps: true });

export default mongoose.model("Store", storeSchema);
