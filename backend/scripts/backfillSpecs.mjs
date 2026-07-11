import mongoose from "mongoose";
import CanonicalProduct from "../models/CanonicalProduct.js";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/price_tracker";

async function main() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGODB_URI);

  const products = await CanonicalProduct.find({}).lean();
  console.log(`Found ${products.length} products`);

  const specFields = ["processor", "gpu", "ram", "storage", "screenSize", "resolution", "os", "color", "battery"];
  let updated = 0;

  for (const p of products) {
    const specs = p.specifications || {};
    const empty = specFields.filter(f => !specs[f]);
    if (empty.length === 0) continue;

    // Try to fill from store offers (image names may have specs embedded)
    // Then try from normalizedTitle
    const title = p.normalizedTitle || "";
    const updates = {};

    for (const field of empty) {
      if (field === "processor" && !specs.processor) {
        const m = title.match(/\b(intel\s+\w+[\w-]*|ryzen\s+\d+|core\s+\w+\s+\d+|m[1-4]\s*(pro|max)?|snapdragon\s+x\s+(elite|plus)?|apple\s+m[1-4])\b/i);
        if (m) updates.processor = m[1];
      }
      if (field === "ram" && !specs.ram) {
        const m = title.match(/(\d+)\s*gb\s*(ram|memory)\b/i) || title.match(/\b(ram)\s+(\d+)\s*gb\b/i);
        if (m) updates.ram = m[0].toUpperCase();
      }
      if (field === "storage" && !specs.storage) {
        const m = title.match(/(\d+\s*(tb|gb))\s*(ssd|hdd|storage)\b/i) || title.match(/(ssd|hdd)\s+(\d+\s*(tb|gb))/i);
        if (m) updates.storage = m[0].toUpperCase();
        else {
          const m2 = title.match(/(\d+\s*(tb|gb))\s*(ssd|hdd)/i);
          if (m2) updates.storage = m2[0].toUpperCase();
        }
      }
      if (field === "screenSize" && !specs.screenSize) {
        const m = title.match(/(\d+\.?\d*)\s*(inch|")/i);
        if (m) updates.screenSize = m[1] + '"';
      }
      if (field === "os" && !specs.os) {
        const m = title.match(/\b(windows\s+\d+|macos|chrome\s*os|linux|android\s+\d+)\b/i);
        if (m) updates.os = m[1];
      }
      if (field === "color" && !specs.color) {
        const m = title.match(/\b(black|white|silver|blue|green|red|purple|gold|gray|grey|pink|titanium)\b/i);
        if (m) updates.color = m[1];
      }
      if (field === "gpu" && !specs.gpu) {
        const m = title.match(/\b(rtx\s+\d+|gtx\s+\d+|rx\s+\d+|arc\s+\d+|iris\s+xe|radeon\s+\w+|geforce\s+\w+|intel\s+uhd|intel\s+hd)\b/i);
        if (m) updates.gpu = m[1];
      }
    }

    if (Object.keys(updates).length === 0) continue;

    await CanonicalProduct.updateOne(
      { _id: p._id },
      { $set: Object.fromEntries(Object.entries(updates).map(([k, v]) => [`specifications.${k}`, v])) }
    );
    updated++;
    console.log(`  #${p._id}: ${Object.keys(updates).join(", ")} (${(p.normalizedTitle || "").slice(0, 50)})`);
  }

  console.log(`\nUpdated ${updated}/${products.length} products with backfilled specs`);
  await mongoose.disconnect();
  console.log("Done.");
}

main().catch(err => { console.error(err); process.exit(1); });
