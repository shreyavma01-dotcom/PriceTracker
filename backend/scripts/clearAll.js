import mongoose from "mongoose";

async function clearAll() {
  await mongoose.connect("mongodb://127.0.0.1:27017/price_tracker");
  console.log("Connected");

  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  for (const col of collections) {
    await db.collection(col.name).deleteMany({});
    console.log("Cleared: " + col.name);
  }

  console.log("All collections cleared");
  process.exit(0);
}

clearAll().catch((err) => { console.error(err); process.exit(1); });
