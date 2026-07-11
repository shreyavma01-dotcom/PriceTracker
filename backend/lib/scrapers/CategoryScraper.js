import { searchAllStores } from "./SearchManager.js";
import { getCategoryLabel } from "./KeywordManager.js";
import { info, updateCategorySummary } from "./Logger.js";
import Pipeline from "./pipeline/Pipeline.js";

export async function scrapeCategory(category, keywords, maxResults = 10, _detailQueue) {
  info("CATEGORY", `=== ${category}: ${keywords.length} keywords, maxResults=${maxResults} ===`);

  const targetCrossStore = 50;
  const allSearchResults = [];
  const seenUrls = new Set();

  // Phase 1: Search all keywords — collect ALL unique results across every store
  for (const keyword of keywords) {
    const results = await searchAllStores(keyword, maxResults, category);
    for (const r of results) {
      const urlKey = r.url?.trim().toLowerCase();
      if (urlKey && !seenUrls.has(urlKey)) {
        r.category = r.category || getCategoryLabel(category);
        seenUrls.add(urlKey);
        allSearchResults.push(r);
      }
    }
    info("CATEGORY", `${category} | "${keyword}" | ${results.length} results (${allSearchResults.length} cumulative unique)`);
  }

  info("CATEGORY", `${category}: ${allSearchResults.length} total unique results from all keywords`);

  // Phase 2: Run pipeline — stage to StagingProduct, extract details, match, create CanonicalProducts
  const pipeline = new Pipeline();
  const result = await pipeline.runForCategory(allSearchResults, category);
  const created = result.created || 0;

  info("CATEGORY", `${category}: Pipeline created ${created} cross-store canonical products`);
  info("CATEGORY", `  Staged: ${result.stats.staged}, Detailed: ${result.stats.detailed}, Candidates: ${result.stats.candidates}, Matches: ${result.stats.matches}, Rejects: ${result.stats.rejects}`);

  updateCategorySummary(category, {
    keywordsUsed: keywords.length,
    searchResults: allSearchResults.length,
    crossStoreGroups: created,
    saved: created,
    target: targetCrossStore,
  });

  return {
    category,
    saved: created,
    target: targetCrossStore,
    searchResults: allSearchResults.length,
  };
}
