import mongoose from "mongoose";

import CanonicalProduct from "../models/CanonicalProduct.js";
import { cleanModelNumber } from "../lib/validators/identifierValidator.js";

const ALLOWED_CATEGORIES = new Set(["Mobiles", "Laptops", "TVs", "Beauty Appliances"]);

function normalizeCategory(cat) {
  if (!cat) return "";
  const t = String(cat).trim().toLowerCase();
  if (t === "mobiles" || t === "mobile") return "Mobiles";
  if (t === "laptops" || t === "laptop") return "Laptops";
  if (t === "tvs" || t === "tv" || t === "television") return "TVs";
  if (t === "beauty appliances" || t === "beauty") return "Beauty Appliances";
  return cat;
}

function isAllowedCategory(cat) {
  const normalized = normalizeCategory(cat);
  return ALLOWED_CATEGORIES.has(normalized);
}

async function normalizeInvalidCategories() {
  const products = await CanonicalProduct.find({}).select({ _id: 1, category: 1 }).lean();
  const toDelete = [];
  const toNormalize = [];
  for (const doc of products) {
    if (!isAllowedCategory(doc.category)) {
      toDelete.push(doc._id);
    } else {
      const normalized = normalizeCategory(doc.category);
      if (normalized !== doc.category) {
        toNormalize.push({ id: doc._id, from: doc.category, to: normalized });
      }
    }
  }
  if (toNormalize.length) {
    const ops = toNormalize.map(n => ({
      updateOne: { filter: { _id: n.id }, update: { $set: { category: n.to } } },
    }));
    await CanonicalProduct.bulkWrite(ops);
  }
  if (toDelete.length) {
    await CanonicalProduct.deleteMany({ _id: { $in: toDelete } });
    return { examined: products.length, toDeleteCount: toDelete.length, normalized: toNormalize.length };
  }
  return { examined: products.length, toDeleteCount: 0, normalized: toNormalize.length };
}

async function cleanInvalidModelNumbers() {
  const products = await CanonicalProduct.find({
    modelNumber: { $exists: true, $ne: "" },
  }).select({ _id: 1, modelNumber: 1 }).lean();

  const ops = [];
  let cleaned = 0;
  for (const doc of products) {
    const cleanedVal = cleanModelNumber(doc.modelNumber);
    if (cleanedVal !== doc.modelNumber) {
      ops.push({
        updateOne: { filter: { _id: doc._id }, update: { $set: { modelNumber: cleanedVal } } },
      });
      if (!cleanedVal) cleaned++;
    }
  }
  if (ops.length) await CanonicalProduct.bulkWrite(ops);
  return { invalidModelNumbersCleaned: ops.length, emptied: cleaned };
}

async function deleteSingleStore() {
  const single = (await CanonicalProduct.find({}).lean())
    .filter(c => new Set(c.stores.map(s => s.store)).size < 2)
    .map(c => c._id);
  if (single.length > 0) {
    await CanonicalProduct.deleteMany({ _id: { $in: single } });
  }
  return { deletedCount: single.length };
}

export async function cleanupDatabase({ dryRun = false } = {}) {
  const startTime = Date.now();
  const stats = { dryRun };

  if (dryRun) {
    const products = await CanonicalProduct.find({}).select({ _id: 1, category: 1 }).lean();
    stats.examinedCategoryProducts = products.length;
    stats.toDeleteCategoryCount = products.filter(p => !isAllowedCategory(p.category)).length;
    const singleStoreCount = (await CanonicalProduct.find({}).lean()).filter(c => c.stores.length < 2).length;
    stats.singleStoreCount = singleStoreCount;
    return stats;
  }

  const catRes = await normalizeInvalidCategories();
  stats.categoryDeleted = catRes;

  const modelRes = await cleanInvalidModelNumbers();
  stats.modelNumberCleaned = modelRes;

  const singleRes = await deleteSingleStore();
  stats.singleStoreDeleted = singleRes;

  const remainingProducts = await CanonicalProduct.countDocuments({});
  const remainingCategories = (await CanonicalProduct.distinct("category")).filter(Boolean).length;

  console.log(`[Cleanup] Invalid categories removed: ${catRes.toDeleteCount}`);
  console.log(`[Cleanup] Model numbers cleaned: ${modelRes.invalidModelNumbersCleaned}`);
  console.log(`[Cleanup] Single-store canonicals removed: ${singleRes.deletedCount}`);
  console.log(`[Cleanup] Canonical products remaining: ${remainingProducts}`);
  console.log(`[Cleanup] Execution time: ${Date.now() - startTime}ms`);

  stats.remainingProducts = remainingProducts;
  stats.remainingCategories = remainingCategories;
  stats.elapsed = Date.now() - startTime;
  return stats;
}

export { ALLOWED_CATEGORIES, cleanInvalidModelNumbers };
