import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import productRoutes from "./routes/products.js";
import reportRoutes from "./routes/reports.js";
import scrapeRoutes from "./routes/scrape.js";
import watchRoutes from "./routes/watches.js";
import imageRoutes from "./routes/images.js";
import authRoutes from "./routes/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";
import cron from "node-cron";
import { runScrapeJob } from "./jobs/scrapeJob.js";
import { detectStore, extractSearchTerms } from "./services/urlParser.js";
import { scrapeCromaProduct } from "./services/scraper.js";
import Product from "./models/Products.js";

dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Price Tracker API Running" });
});

app.use("/api/products", productRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/scrape", scrapeRoutes);
app.use("/api/watches", watchRoutes);
app.use("/api/images", imageRoutes);
app.use("/api/auth", authRoutes);

// Lookup a product from a store URL
app.post("/api/lookup", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "URL required" });
    const store = detectStore(url);
    if (!store) return res.status(400).json({ error: "Unsupported store. Use Amazon, Flipkart, or Croma links." });

    // Try to find existing product by URL
    let product = await Product.findOne({ url }).lean();
    if (product) return res.json({ product, source: "db" });

    // For Croma, try to scrape the product page directly
    if (store === "croma") {
      const scraped = await scrapeCromaProduct(url, "", "Uncategorized");
      if (scraped) {
        product = await Product.create(scraped);
        return res.json({ product, source: "scraped" });
      }
    }

    // For Amazon, search by ASIN
    if (store === "amazon") {
      const terms = extractSearchTerms(url);
      if (terms?.byAsin) {
        const existing = await Product.findOne({ asin: terms.search }).lean();
        if (existing) return res.json({ product: existing, source: "db" });
      }
    }

    // Fallback: search by extracted keywords from URL
    const keywords = decodeURIComponent(url.split("/").pop() || "").replace(/[_-]/g, " ").slice(0, 50);
    if (keywords.length > 5) {
      const matches = await Product.find({ name: { $regex: keywords.split(" ").slice(0, 3).join("|"), $options: "i" } }).limit(5).lean();
      if (matches.length) return res.json({ products: matches, source: "search" });
    }

    res.status(404).json({ error: "Product not found. Try searching by name." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Schedule scrape every 6 hours
cron.schedule("0 */6 * * *", () => {
  console.log("Starting scheduled scrape...");
  runScrapeJob();
});
