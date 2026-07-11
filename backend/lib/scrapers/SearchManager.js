import { searchAmazon } from "./stores/AmazonSearcher.js";
import { searchFlipkart } from "./stores/FlipkartSearcher.js";
import { searchCroma } from "./stores/CromaSearcher.js";
import { info, warn, saveDebugArtifact, updateCategorySummary } from "./Logger.js";
import { takeScreenshot } from "./browser.js";

const SEARCHERS = {
  amazon: { fn: searchAmazon, delay: 6000 },
  flipkart: { fn: searchFlipkart, delay: 3000 },
  croma: { fn: searchCroma, delay: 3000 },
};

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

export async function searchStore(store, keyword, maxResults, category) {
  const searcher = SEARCHERS[store];
  if (!searcher) return [];

  info("SEARCH", `${store} | "${keyword}" | max=${maxResults}`);

  try {
    const result = await searcher.fn(keyword, maxResults);
    const count = result.results?.length || 0;

    if (result.challenge) {
      warn("SEARCH", `${store} | "${keyword}" | CHALLENGE PAGE`);
      await saveDebugArtifact(category, keyword, store, `https://www.amazon.in/s?k=${encodeURIComponent(keyword)}`, `Challenge detected: ${result.error}`, null);
    }

    if (count === 0 && !result.challenge) {
      warn("SEARCH", `${store} | "${keyword}" | 0 results (status=${result.status})`);
      if (result.status === 0 && result.error) {
        const debugHtml = `Search failed: ${result.error}`;
        await saveDebugArtifact(category, keyword, store, `search-${store}-${keyword}`, debugHtml, null);
      }
    }

    if (count > 0) {
      info("SEARCH", `${store} | "${keyword}" | ${count} results`);
    }

    await sleep(searcher.delay);
    return result.results || [];
  } catch (err) {
    warn("SEARCH", `${store} | "${keyword}" | ERROR: ${err.message}`);
    return [];
  }
}

export async function searchAllStores(keyword, maxResults, category) {
  const allResults = [];

  for (const store of ["amazon", "flipkart", "croma"]) {
    const results = await searchStore(store, keyword, maxResults, category);
    for (const r of results) {
      r._keyword = keyword;
      allResults.push(r);
    }
  }

  return allResults;
}
