import fs from "fs";
import path from "path";

const DEBUG_DIR = path.resolve("debug");

function ensureDebugDir() {
  if (!fs.existsSync(DEBUG_DIR)) fs.mkdirSync(DEBUG_DIR, { recursive: true });
}

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

export function log(level, tag, message, data = null) {
  const line = `[${new Date().toISOString()}] [${level}] [${tag}] ${message}`;
  console.log(line);
  if (data) console.log(JSON.stringify(data, null, 2).slice(0, 500));
}

export function info(tag, message, data) { return log("INFO", tag, message, data); }
export function warn(tag, message, data) { return log("WARN", tag, message, data); }
export function error(tag, message, data) { return log("ERROR", tag, message, data); }

export async function saveDebugArtifact(category, keyword, store, url, html, screenshotBuffer) {
  ensureDebugDir();
  const ts = timestamp();
  const safeName = `${category}_${keyword}_${store}_${ts}`.replace(/[^a-zA-Z0-9_-]/g, "_");

  if (html) {
    const htmlPath = path.join(DEBUG_DIR, `${safeName}.html`);
    fs.writeFileSync(htmlPath, html);
    info("DEBUG", `Saved HTML: ${htmlPath}`);
  }
  if (screenshotBuffer) {
    const imgPath = path.join(DEBUG_DIR, `${safeName}.png`);
    fs.writeFileSync(imgPath, screenshotBuffer);
    info("DEBUG", `Saved screenshot: ${imgPath}`);
  }
}

let summaries = {};

export function initCategorySummary(category) {
  summaries[category] = {
    category,
    searchResults: 0,
    crossStoreCandidates: 0,
    canonicalCreated: 0,
    canonicalUpdated: 0,
    amazonMatches: 0,
    flipkartMatches: 0,
    cromaMatches: 0,
    priceUpdates: 0,
    failedDetailPages: 0,
    retryQueueRemaining: 0,
    startTime: Date.now(),
  };
}

export function updateCategorySummary(category, key, value) {
  if (!summaries[category]) initCategorySummary(category);
  if (arguments.length === 2 && typeof key === "object") {
    Object.assign(summaries[category], key);
    return;
  }
  if (typeof summaries[category][key] !== "undefined") {
    summaries[category][key] += value;
  }
}

export function printFinalSummary(results) {
  console.log("\n========== FINAL SCRAPE SUMMARY ==========");
  console.log(`Categories: ${results.length}`);
  let totalSaved = 0;
  let totalSearched = 0;
  for (const r of results) {
    console.log(`  ${r.category}: ${r.saved}/${r.target} saved (${r.searchResults} search results)`);
    totalSaved += r.saved || 0;
    totalSearched += r.searchResults || 0;
  }
  console.log(`Total: ${totalSaved} products saved from ${totalSearched} search results`);
  console.log("==========================================\n");
}

export function setCategorySummary(category, key, value) {
  if (!summaries[category]) initCategorySummary(category);
  summaries[category][key] = value;
}

export function printCategorySummary(category) {
  const s = summaries[category];
  if (!s) return;
  const elapsed = ((Date.now() - s.startTime) / 1000).toFixed(1);
  console.log(`\n========== Category Summary: ${category} ==========`);
  console.log(`  Search Results: ${s.searchResults}`);
  console.log(`  Cross-Store Candidates: ${s.crossStoreCandidates}`);
  console.log(`  Canonical Products Created: ${s.canonicalCreated}`);
  console.log(`  Canonical Products Updated: ${s.canonicalUpdated}`);
  console.log(`  Amazon Matches: ${s.amazonMatches}`);
  console.log(`  Flipkart Matches: ${s.flipkartMatches}`);
  console.log(`  Croma Matches: ${s.cromaMatches}`);
  console.log(`  Price Updates: ${s.priceUpdates}`);
  console.log(`  Failed Detail Pages: ${s.failedDetailPages}`);
  console.log(`  Retry Queue Remaining: ${s.retryQueueRemaining}`);
  console.log(`  Time Taken: ${elapsed}s`);
  console.log("========================================\n");
}

export function getAllSummaries() {
  return Object.values(summaries);
}

export function getCategorySummary(category) {
  return summaries[category];
}
