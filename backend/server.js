import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import productRoutes from "./routes/products.js";
import reportRoutes from "./routes/reports.js";
import scrapeRoutes from "./routes/scrape.js";
import watchRoutes from "./routes/watches.js";
import authRoutes from "./routes/auth.js";
import storeRoutes from "./routes/stores.js";

import { errorHandler } from "./middleware/errorHandler.js";
import cron from "node-cron";
import { runScrapeJob } from "./jobs/scrapeJob.js";
import { seedUsers } from "./seed.js";
connectDB();
seedUsers();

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
app.use("/api/auth", authRoutes);
app.use("/api/stores", storeRoutes);

app.get("/api/alerts/triggered", (req, res) => {
  res.json({ alerts: [] });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

let _scraping = false;
cron.schedule("0 * * * *", async () => {
  if (_scraping) { console.log("[Scheduler] Previous scrape still running, skipping..."); return; }
  _scraping = true;
  console.log("Starting scheduled scrape...");
  try {
    await runScrapeJob();
  } catch (err) {
    console.error("[Scheduled Job Error]", err);
  } finally {
    _scraping = false;
  }
});
