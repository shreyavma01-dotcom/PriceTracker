import ScrapeLog from "../models/ScrapeLog.js";
import { runScrapeJob } from "../jobs/scrapeJob.js";

export async function triggerScrape(req, res) {
  try {
    const store = req.query.store || null;
    res.json({ message: `Scraping ${store || "all stores"} started` });
    runScrapeJob(store).catch((err) => console.error("[Scrape] Job error:", err));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getLogs(req, res) {
  try {
    const { page = 1, limit = 20 } = req.query;
    const total = await ScrapeLog.countDocuments();
    const logs = await ScrapeLog.find()
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .lean();
    res.json({ logs, total, page: Number(page), totalPages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
