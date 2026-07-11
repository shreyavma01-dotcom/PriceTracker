import StagingProduct from "./StagingProduct.js";
import { matchPair, generateCandidates } from "./DeterministicMatcher.js";
import { createCanonicalFromGroup } from "./CanonicalCreator.js";
import { updatePriceHistory } from "../PriceUpdater.js";
import { info } from "../Logger.js";

class Pipeline {
  constructor() {
    this.stats = { staged: 0, detailed: 0, candidates: 0, matches: 0, canonicals: 0, rejects: 0 };
  }

  // Stage 1: Save search results as staging products
  async stageSearchResults(searchResults) {
    let count = 0;
    for (const item of searchResults) {
      try {
        await StagingProduct.findOneAndUpdate(
          { url: item.url },
          {
            $set: {
              store: item.store,
              url: item.url,
              title: item.name || item.title || "",
              brand: item.brand || "",
              category: item.category || "",
              price: item.currentPrice || 0,
              originalPrice: item.originalPrice || 0,
              image: item.imageUrl || item.image || "",
              searchKeyword: item.searchKeyword || "",
              searchTimestamp: new Date(),
            },
            $setOnInsert: {
              normalizedAttributes: {},
              detailExtracted: false,
              detailAttempted: false,
              matched: false,
            },
          },
          { upsert: true }
        );
        count++;
      } catch (err) {
        info("PIPELINE", "Error staging " + (item.url || "").slice(0, 50) + ": " + err.message);
      }
    }
    this.stats.staged += count;
    info("PIPELINE", "Stage 1: Staged " + count + " products");
    return count;
  }

  // Stage 2: Extract detail attributes for all unextracted staging products
  async extractDetails(category) {
    const pending = await StagingProduct.find({
      category: { $regex: new RegExp("^" + category + "$", "i") },
      detailAttempted: false,
    });

    info("PIPELINE", "Stage 2: " + pending.length + " products pending detail extraction");

    let extracted = 0;
    for (const product of pending) {
      try {
        await this._extractSingle(product);
        extracted++;
      } catch (err) {
        info("PIPELINE", "Detail extraction failed for " + (product.url || "").slice(0, 50) + ": " + err.message);
        product.detailAttempted = true;
        product.detailError = err.message;
        await product.save();
      }
    }

    this.stats.detailed += extracted;
    info("PIPELINE", "Stage 2: Extracted details for " + extracted + " products");
    return extracted;
  }

  async _extractSingle(product) {
    const store = product.store;
    const url = product.url;

    let extractor;
    try {
      const { identifyStore, STORE_DETAIL_EXTRACTORS } = await import("../DetailScraper.js");
      const storeName = identifyStore(url);
      extractor = STORE_DETAIL_EXTRACTORS[storeName];
    } catch {
      product.detailAttempted = true;
      product.detailError = "No extractor available";
      await product.save();
      return;
    }

    if (!extractor) {
      product.detailAttempted = true;
      product.detailError = "No extractor for store";
      await product.save();
      return;
    }

    let html;
    try {
      const { renderedHTML } = await import("../browser.js");
      html = await renderedHTML(url, "", 35000);
    } catch (err) {
      product.detailAttempted = true;
      product.detailError = "Render failed: " + err.message;
      await product.save();
      return;
    }

    if (!html || html.length < 100) {
      product.detailAttempted = true;
      product.detailError = "Empty HTML";
      await product.save();
      return;
    }

    const extracted = await extractor(html, url);
    if (!extracted || (!extracted.name && !extracted.currentPrice)) {
      product.detailAttempted = true;
      product.detailError = "No data extracted";
      await product.save();
      return;
    }

    const attrs = product.normalizedAttributes || {};

    const fieldMappings = {
      manufacturerModel: "modelNumber",
      family: "series",
      color: "color",
      weight: "weight",
      cpuBrand: "cpuBrand",
      cpuFamily: "cpuFamily",
      cpuModel: "cpuModel",
      cpuGeneration: "cpuGeneration",
      cpuFull: "processor",
      gpuBrand: "gpuBrand",
      gpuFamily: "gpuFamily",
      gpuFull: "gpu",
      ramAmount: "ram",
      ramUnit: "ramUnit",
      ramFull: "ram",
      storageAmount: "storage",
      storageUnit: "storageUnit",
      storageType: "storageType",
      storageFull: "storage",
      display: "display",
      refreshRate: "refreshRate",
      screenSizeValue: "screenSize",
      screenSizeUnit: "screenSizeUnit",
      screenSizeFull: "screenSize",
      os: "os",
      chipset: "chipset",
      battery: "battery",
      rearCamera: "rearCamera",
      frontCamera: "frontCamera",
      displayTechnology: "displayTechnology",
      resolution: "resolution",
      applianceType: "applianceType",
      powerAmount: "power",
      powerUnit: "powerUnit",
      powerFull: "power",
      runtime: "runtime",
      capacity: "capacity",
      loadingType: "loadingType",
      washPrograms: "washPrograms",
      spinSpeed: "spinSpeed",
      drumMaterial: "drumMaterial",
      doorType: "doorType",
      frostType: "frostType",
      compressorType: "compressorType",
      shelfMaterial: "shelfMaterial",
      energyRating: "energyRating",
      connectivity: "connectivity",
      batteryLife: "batteryLife",
      noiseCancellation: "noiseCancellation",
      waterResistance: "waterResistance",
      driverUnit: "driverUnit",
      sensor: "sensor",
      zoom: "zoom",
      megapixel: "megapixel",
      compatibility: "compatibility",
    };

    for (const [attrField, extractField] of Object.entries(fieldMappings)) {
      if (extracted[extractField]) {
        attrs[attrField] = extracted[extractField];
      }
    }

    if (extracted.name) product.title = extracted.name;
    if (extracted.currentPrice) product.price = extracted.currentPrice;
    if (extracted.originalPrice) product.originalPrice = extracted.originalPrice;
    if (extracted.imageUrl) product.image = extracted.imageUrl;
    if (extracted.brand) product.brand = extracted.brand;

    product.normalizedAttributes = attrs;
    product.detailExtracted = true;
    product.detailAttempted = true;
    await product.save();
  }

  // Stage 3+4+5: Generate candidates and match
  async matchCategory(category) {
    const staged = await StagingProduct.find({
      category: { $regex: new RegExp("^" + category + "$", "i") },
      matched: false,
      detailAttempted: true,
    });

    if (staged.length < 2) {
      info("PIPELINE", "Stage 3-5: Only " + staged.length + " products for " + category + ", skipping");
      return [];
    }

    info("PIPELINE", "Stage 3-5: Processing " + staged.length + " staged products for " + category);

    const candidates = generateCandidates(staged);
    this.stats.candidates += candidates.length;
    info("PIPELINE", "Stage 4: Generated " + candidates.length + " candidate pairs");

    // Match all candidates, collect successful groups
    const matchedGroups = [];
    const usedIds = new Set();

    for (const pair of candidates) {
      if (usedIds.has(pair.a._id.toString()) || usedIds.has(pair.b._id.toString())) continue;

      const result = matchPair(pair.a, pair.b);

      if (result.match) {
        const anchorLabel = pair.a.store + ": " + (pair.a.title || "").slice(0, 50);
        const candidateLabel = pair.b.store + ": " + (pair.b.title || "").slice(0, 50);
        const matchedFields = result.matched?.length ? " ✓ " + result.matched.join(", ") : "";
        info("MATCH", "MATCH" + matchedFields + " | " + result.reason);
        info("MATCH", "  " + anchorLabel);
        info("MATCH", "  " + candidateLabel);
        info("MATCH", "  " + result.detail);

        matchedGroups.push([pair.a, pair.b]);
        usedIds.add(pair.a._id.toString());
        usedIds.add(pair.b._id.toString());
        this.stats.matches++;
      } else {
        const rejectedFields = result.rejected?.length ? " ✗ " + result.rejected.join(", ") : "";
        info("MATCH", "REJECT" + rejectedFields + " | " + result.reason + ": " + result.detail);
        this.stats.rejects++;
      }
    }

    // Try to extend groups with additional stores
    const extendedGroups = [];
    for (const group of matchedGroups) {
      const existingStores = new Set(group.map(p => p.store));
      const remaining = staged.filter(p => !usedIds.has(p._id.toString()) && !existingStores.has(p.store));

      let extended = [...group];
      for (const candidate of remaining) {
        if (existingStores.has(candidate.store)) continue;

        const ref = extended[0];
        const result = matchPair(ref, candidate);
        if (result.match) {
          extended.push(candidate);
          existingStores.add(candidate.store);
          usedIds.add(candidate._id.toString());
          const matchedFields = result.matched?.length ? " ✓ " + result.matched.join(", ") : "";
          info("MATCH", "Extended group with " + candidate.store + matchedFields + ": " + result.reason);
        } else {
          const rejectedFields = result.rejected?.length ? " ✗ " + result.rejected.join(", ") : "";
          info("MATCH", "Reject extension for " + candidate.store + rejectedFields + ": " + result.reason + ": " + result.detail);
        }
      }

      extendedGroups.push(extended);
    }

    this.stats.matches = extendedGroups.length;
    info("PIPELINE", "Stage 5: " + extendedGroups.length + " matched groups formed");
    return extendedGroups;
  }

  // Stage 6: Create canonical products from matched groups
  async createCanonicals(groups) {
    let created = 0;
    for (const group of groups) {
      if (group.length < 2) continue;

      const canonical = await createCanonicalFromGroup(group);

      if (canonical) {
        created++;

        for (const product of group) {
          await StagingProduct.findOneAndUpdate(
            { _id: product._id },
            {
              $set: {
                matched: true,
                canonicalProductId: canonical._id,
                matchGroupKey: canonical.canonicalName,
              },
            }
          );

          if (product.price && product.price > 0) {
            try {
              await updatePriceHistory(canonical._id, {
                store: product.store,
                currentPrice: product.price,
              });
            } catch { }
          }
        }
      }
    }

    this.stats.canonicals += created;
    info("PIPELINE", "Stage 6: Created " + created + " canonical products");
    return created;
  }

  // Run the full pipeline for a category
  async runForCategory(searchResults, category) {
    this.resetStats();
    info("PIPELINE", "Starting pipeline for " + category + " (" + searchResults.length + " search results)");

    await this.stageSearchResults(searchResults);
    await this.extractDetails(category);
    const groups = await this.matchCategory(category);
    const created = await this.createCanonicals(groups);

    info("PIPELINE", "Pipeline complete for " + category + ": " + created + " canonical products");
    return { created, stats: this.stats };
  }

  resetStats() {
    this.stats = { staged: 0, detailed: 0, candidates: 0, matches: 0, canonicals: 0, rejects: 0 };
  }
}

export default Pipeline;
