import mongoose from "mongoose";

const normalizedAttributesSchema = new mongoose.Schema({
  // Common
  manufacturerModel: { type: String, default: "" },
  family: { type: String, default: "" },
  color: { type: String, default: "" },
  weight: { type: String, default: "" },

  // Laptop
  cpuBrand: { type: String, default: "" },
  cpuFamily: { type: String, default: "" },
  cpuModel: { type: String, default: "" },
  cpuGeneration: { type: String, default: "" },
  cpuFull: { type: String, default: "" },
  gpuBrand: { type: String, default: "" },
  gpuFamily: { type: String, default: "" },
  gpuFull: { type: String, default: "" },
  ramAmount: { type: Number, default: 0 },
  ramUnit: { type: String, default: "GB" },
  ramFull: { type: String, default: "" },
  storageAmount: { type: Number, default: 0 },
  storageUnit: { type: String, default: "GB" },
  storageType: { type: String, default: "" },
  storageFull: { type: String, default: "" },
  display: { type: String, default: "" },
  refreshRate: { type: String, default: "" },
  screenSizeValue: { type: Number, default: 0 },
  screenSizeUnit: { type: String, default: "inch" },
  screenSizeFull: { type: String, default: "" },
  os: { type: String, default: "" },

  // Mobile
  chipset: { type: String, default: "" },
  battery: { type: String, default: "" },
  rearCamera: { type: String, default: "" },
  frontCamera: { type: String, default: "" },

  // TV
  displayTechnology: { type: String, default: "" },
  resolution: { type: String, default: "" },

  // Washing Machine
  capacity: { type: String, default: "" },
  loadingType: { type: String, default: "" },
  washPrograms: { type: String, default: "" },
  spinSpeed: { type: String, default: "" },
  drumMaterial: { type: String, default: "" },

  // Refrigerator
  doorType: { type: String, default: "" },
  frostType: { type: String, default: "" },
  compressorType: { type: String, default: "" },
  shelfMaterial: { type: String, default: "" },
  energyRating: { type: String, default: "" },

  // Electronics (generic)
  connectivity: { type: String, default: "" },
  batteryLife: { type: String, default: "" },
  noiseCancellation: { type: String, default: "" },
  waterResistance: { type: String, default: "" },
  driverUnit: { type: String, default: "" },
  sensor: { type: String, default: "" },
  zoom: { type: String, default: "" },
  megapixel: { type: String, default: "" },
  compatibility: { type: String, default: "" },
}, { _id: false });

const stagingProductSchema = new mongoose.Schema({
  store: { type: String, required: true, enum: ["amazon", "flipkart", "croma"] },
  url: { type: String, required: true },
  title: { type: String, default: "" },
  brand: { type: String, default: "" },
  category: { type: String, default: "" },
  price: { type: Number, default: 0 },
  originalPrice: { type: Number, default: 0 },
  image: { type: String, default: "" },
  searchKeyword: { type: String, default: "" },
  searchTimestamp: { type: Date, default: Date.now },

  detailExtracted: { type: Boolean, default: false },
  detailAttempted: { type: Boolean, default: false },
  detailError: { type: String, default: "" },

  normalizedAttributes: { type: normalizedAttributesSchema, default: () => ({}) },

  productType: { type: String, default: "" },
  matchDiagnostics: { type: [{
    step: { type: String },
    passed: { type: Boolean },
    detail: { type: String },
  }], default: [] },

  matched: { type: Boolean, default: false },
  canonicalProductId: { type: mongoose.Schema.Types.ObjectId, ref: "CanonicalProduct", default: null },
  matchGroupKey: { type: String, default: "" },
}, { timestamps: true });

stagingProductSchema.index({ url: 1 }, { unique: true });
stagingProductSchema.index({ category: 1, brand: 1, matched: 1 });
stagingProductSchema.index({ matchGroupKey: 1 });

export default mongoose.model("StagingProduct", stagingProductSchema);
