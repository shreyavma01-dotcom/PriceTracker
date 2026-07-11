import mongoose from "mongoose";

const storeOfferSchema = new mongoose.Schema(
  {
    store: { type: String, required: true, enum: ["amazon", "flipkart", "croma"] },
    productId: { type: String, default: "" },
    name: { type: String, default: "" },
    url: { type: String, default: "" },

    currentPrice: { type: Number, required: true },
    originalPrice: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },

    rating: { type: Number, default: 0 },
    reviews: { type: Number, default: 0 },

    availability: { type: Boolean, default: true },
    seller: { type: String, default: "" },
    image: { type: String, default: "" },
    delivery: { type: String, default: "" },

    lastUpdated: { type: Date, default: Date.now },
  },
  { _id: false }
);

function deduplicateStores(doc) {
  if (!doc.stores || !Array.isArray(doc.stores)) return;

  const seen = new Map();
  for (const s of doc.stores) {
    if (!s.store) continue;
    seen.set(s.store, s);
  }

  doc.stores = Array.from(seen.values());

  const prices = doc.stores
    .map((s) => s.currentPrice)
    .filter((p) => Number.isFinite(p) && p > 0);

  if (prices.length) {
    const minPrice = Math.min(...prices);
    doc.cheapestPrice = minPrice;
    doc.cheapestStore =
      doc.stores.find((s) => s.currentPrice === minPrice)?.store || "";
  } else {
    doc.cheapestPrice = 0;
    doc.cheapestStore = "";
  }

  doc.matchedStores = new Set(doc.stores.map((s) => s.store)).size;
}

const canonicalProductSchema = new mongoose.Schema(
  {
    canonicalName: { type: String, required: true, index: true },
    normalizedTitle: { type: String, default: "" },

    brand: { type: String, default: "" },
    category: { type: String, required: true },

    modelNumber: { type: String, default: "" },
    sku: { type: String, default: "" },
    mpn: { type: String, default: "" },
    upc: { type: String, default: "" },

    specifications: {
      brand: { type: String, default: "" },
      modelNumber: { type: String, default: "" },
      series: { type: String, default: "" },
      color: { type: String, default: "" },
      weight: { type: String, default: "" },
      dimensions: { type: String, default: "" },
      warranty: { type: String, default: "" },

      // TV
      screenSize: { type: String, default: "" },
      displayTechnology: { type: String, default: "" },
      resolution: { type: String, default: "" },
      refreshRate: { type: String, default: "" },
      hdrSupport: { type: String, default: "" },
      operatingSystem: { type: String, default: "" },
      processor: { type: String, default: "" },
      ram: { type: String, default: "" },
      storage: { type: String, default: "" },
      audioOutput: { type: String, default: "" },
      speakerConfig: { type: String, default: "" },
      hdmiPorts: { type: String, default: "" },
      usbPorts: { type: String, default: "" },
      wifi: { type: String, default: "" },
      bluetooth: { type: String, default: "" },
      chromecastAirplay: { type: String, default: "" },
      voiceAssistant: { type: String, default: "" },
      powerConsumption: { type: String, default: "" },
      wallMountSupport: { type: String, default: "" },

      // Laptop
      processorGeneration: { type: String, default: "" },
      gpu: { type: String, default: "" },
      ramType: { type: String, default: "" },
      ramExpandable: { type: String, default: "" },
      storageType: { type: String, default: "" },
      displaySize: { type: String, default: "" },
      displayType: { type: String, default: "" },
      brightness: { type: String, default: "" },
      keyboard: { type: String, default: "" },
      webcam: { type: String, default: "" },
      battery: { type: String, default: "" },
      fastCharging: { type: String, default: "" },
      ports: { type: String, default: "" },

      // Mobile
      model: { type: String, default: "" },
      chipset: { type: String, default: "" },
      rearCamera: { type: String, default: "" },
      frontCamera: { type: String, default: "" },
      wirelessCharging: { type: String, default: "" },
      simType: { type: String, default: "" },
      g5Support: { type: String, default: "" },
      fingerprintSensor: { type: String, default: "" },
      faceUnlock: { type: String, default: "" },
      ipRating: { type: String, default: "" },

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

      _source: { type: Map, of: String, default: {} },
    },

    stores: { type: [storeOfferSchema], default: [] },

    cheapestPrice: { type: Number, default: 0 },
    cheapestStore: { type: String, default: "" },

    matchedStores: { type: Number, default: 0 },
  },
  { timestamps: true }
);

canonicalProductSchema.pre("save", function () {
  deduplicateStores(this);
});

canonicalProductSchema.pre("findOneAndUpdate", function () {
  const update = this.getUpdate();
  if (update && update.$set && update.$set.stores) {
    const stores = update.$set.stores;
    const seen = new Map();
    for (const s of stores) {
      if (s.store) seen.set(s.store, s);
    }
    update.$set.stores = Array.from(seen.values());
  }
});

canonicalProductSchema.index({ canonicalName: 1, brand: 1, category: 1 });
canonicalProductSchema.index({ modelNumber: 1 });
canonicalProductSchema.index({ upc: 1 });
canonicalProductSchema.index({ "stores.store": 1 });

export default mongoose.model("CanonicalProduct", canonicalProductSchema);
