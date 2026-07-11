import mongoose from "mongoose";
await mongoose.connect("mongodb://127.0.0.1:27017/price_tracker");

const db = mongoose.connection.db;
const canonicals = await db.collection("canonicalproducts").find({}).toArray();
let updated = 0;

for (const doc of canonicals) {
  const stores = doc.stores || [];
  let changed = false;
  for (const s of stores) {
    if (!s.name) {
      s.name = doc.normalizedTitle || "";
      changed = true;
    }
  }
  if (changed) {
    await db.collection("canonicalproducts").updateOne(
      { _id: doc._id },
      { $set: { stores } }
    );
    updated++;
  }
}

console.log(`Backfilled store names on ${updated} canonicals.`);
await mongoose.disconnect();
process.exit(0);
