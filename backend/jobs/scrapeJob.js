import ScrapeLog from "../models/ScrapeLog.js";
import { scrapeAllStores, updateDatabase } from "../services/scraper.js";

export async function runScrapeJob(store) {
  const start = Date.now();

  const { results, errors } = await scrapeAllStores(store);
  const { created, updated } = await updateDatabase(results);

  const storeBreakdown = {};
  for (const r of results) {
    if (!storeBreakdown[r.store]) storeBreakdown[r.store] = { itemsScraped: 0, errorCount: 0 };
    storeBreakdown[r.store].itemsScraped++;
  }
  for (const e of errors) {
    const store = e.store || "unknown";
    if (!storeBreakdown[store]) storeBreakdown[store] = { itemsScraped: 0, errorCount: 0 };
    storeBreakdown[store].errorCount++;
  }

  await ScrapeLog.create({
    status: errors.length > results.length / 2 ? "partial" : errors.length > 0 ? "partial" : "success",
    store: store || "all",
    itemsScraped: results.length,
    failures: errors.slice(0, 50),
    duration: Date.now() - start,
    message: `${created} created, ${updated} updated, ${errors.length} errors`,
    storeBreakdown: Object.entries(storeBreakdown).map(([store, data]) => ({ store, ...data })),
  });

  console.log(`[ScrapeJob] ${results.length} items, ${created} new, ${updated} updated, ${errors.length} errors, ${Date.now() - start}ms`);
}
