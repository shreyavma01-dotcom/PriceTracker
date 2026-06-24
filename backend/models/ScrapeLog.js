import mongoose from "mongoose";

const scrapeLogSchema = new mongoose.Schema({
  status: { type: String, enum: ["success", "partial", "failed"], required: true },
  itemsScraped: { type: Number, default: 0 },
  failures: [{ message: String, url: String }],
  duration: { type: Number },
  message: { type: String },
  timestamp: { type: Date, default: Date.now },

    storeBreakdown: [{
    store: { type: String, enum: ["amazon", "flipkart", "croma"] },
    itemsScraped: { type: Number, default: 0 },
    errorCount: { type: Number, default: 0 },
    duration: { type: Number },
  }],
});

scrapeLogSchema.index({ timestamp: -1 });

export default mongoose.model("ScrapeLog", scrapeLogSchema);
