import { initBrowser, closeBrowser } from "./browser.js";
import { getKeywords, getFallbackKeywords, markAllKeywordsUsed, getCategoryNames } from "./KeywordManager.js";
import { scrapeCategory } from "./CategoryScraper.js";
import { info, error, printFinalSummary } from "./Logger.js";

const TARGET_PER_CATEGORY = 50;
const MAX_KEYWORD_BATCHES = 2;
const BATCH_SIZE = 15;

export async function scrapeAllCategories(targetPerCategory = TARGET_PER_CATEGORY, delayBetweenCategories = 5000) {
  info("ORCHESTRATOR", `Starting scrape all categories, target=${targetPerCategory} per category`);

  let browser;
  try {
    browser = await initBrowser();
  } catch (err) {
    error("ORCHESTRATOR", `Failed to init browser: ${err.message}`);
    browser = null;
  }

  const results = [];

  for (const category of getCategoryNames()) {
    const keywords = getKeywords(category);
    const fallbackKeywords = getFallbackKeywords(category);
    const allKeywords = [...keywords, ...fallbackKeywords];
    const chunkSize = Math.min(keywords.length, Math.ceil(allKeywords.length / MAX_KEYWORD_BATCHES));

    let categoryResults;

    for (let batch = 0; batch < MAX_KEYWORD_BATCHES; batch++) {
      const start = batch * chunkSize;
      const end = start + chunkSize;
      const batchKeywords = allKeywords.slice(start, end);
      if (batchKeywords.length === 0) break;

      info("ORCHESTRATOR", `Category ${category}, batch ${batch + 1}/${MAX_KEYWORD_BATCHES}: ${batchKeywords.length} keywords`);

      categoryResults = await scrapeCategory(category, batchKeywords, BATCH_SIZE);

      if (categoryResults?.saved >= targetPerCategory) break;
    }

    markAllKeywordsUsed(category);

    info("ORCHESTRATOR", `Category ${category} complete: ${categoryResults?.saved || 0} saved`);

    if (results.length > 0) {
      await sleep(delayBetweenCategories);
    }

    results.push(categoryResults || { category, saved: 0, target: targetPerCategory, searchResults: 0 });
  }

  if (browser) {
    try { await closeBrowser(); } catch { }
  }

  printFinalSummary(results);

  const totalSaved = results.reduce((sum, r) => sum + (r.saved || 0), 0);
  info("ORCHESTRATOR", `Scrape complete: ${totalSaved} total products across ${results.length} categories`);

  return results;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}
