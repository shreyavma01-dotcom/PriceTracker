import ScrapeLog from "../models/ScrapeLog.js";
import { scrapeAllCategories } from "../lib/scrapers/ScrapeOrchestrator.js";

export async function runScrapeJob(store) {
  const start = Date.now();
  const results = await scrapeAllCategories(50);

  const totalSaved = results.reduce((sum, r) => sum + (r.saved || 0), 0);
  const totalSearched = results.reduce((sum, r) => sum + (r.searchResults || 0), 0);

  await ScrapeLog.create({
    status: totalSaved > 0 ? "success" : "partial",
    store: store || "all",
    itemsScraped: totalSaved,
    failures: [],
    duration: Date.now() - start,
    message: `${totalSaved} products saved across ${results.length} categories (${totalSearched} search results)`,
    storeBreakdown: results.map(r => ({
      category: r.category,
      saved: r.saved,
      target: r.target,
      searched: r.searchResults,
    })),
  });

  console.log(`[ScrapeJob] ${totalSaved} products saved (${totalSearched} search results) in ${Date.now() - start}ms`);
}
