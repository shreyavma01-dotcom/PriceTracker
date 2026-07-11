import mongoose from "mongoose";

const connectDB = async () => {
  const ALLOWED_URI = "mongodb://127.0.0.1:27017/price_tracker";
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;

  if (!uri) {
    throw new Error("Missing MONGODB_URI (expected mongodb://127.0.0.1:27017/price_tracker)");
  }
  if (uri !== ALLOWED_URI) {
    throw new Error(`Invalid MongoDB URI. Only allowed: ${ALLOWED_URI}`);
  }

  try {
    const conn = await mongoose.connect(ALLOWED_URI);

    console.log("✓ Connected to MongoDB");
    console.log(`Database: ${conn.connection.name}`);
    console.log(`URI: ${ALLOWED_URI}`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
};


export default connectDB;