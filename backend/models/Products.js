import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: "" },
    brand: { type: String, default: "" },
    url: { type: String, required: true },
    store: { type: String, required: true, enum: ["amazon", "flipkart", "croma"] },
    category: { type: String, required: true },
    image: { type: String, default: "" },
    images: [{ type: String }],

    currentPrice: { type: Number, required: true },
    originalPrice: { type: Number },
    currency: { type: String, default: "INR" },

    sku: { type: String, default: "" },
    asin: { type: String, default: "" },
    gtin: { type: String, default: "" },

    rating: { type: Number, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },

    inStock: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    priceChange: { type: Number, default: 0 },

    lastChecked: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

productSchema.index({ url: 1, store: 1 }, { unique: true });
productSchema.index({ store: 1 });
productSchema.index({ category: 1 });
productSchema.index({ name: "text" });
productSchema.index({ currentPrice: 1 });
productSchema.index({ priceChange: 1 });

export default mongoose.model("Product", productSchema);
