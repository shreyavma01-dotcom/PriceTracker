import mongoose from "mongoose";

async function check() {
  await mongoose.connect("mongodb://127.0.0.1:27017/price_tracker");
  const users = await mongoose.connection.db.collection("users").find({}).toArray();
  for (const u of users) {
    console.log(`${u.email} (${u.role})`);
  }
  process.exit(0);
}
check().catch(e => { console.error(e); process.exit(1); });
