import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDB() {
  if (env.nodeEnv === "production" && !process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI environment variable is required in production.");
  }
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 15000,
  });
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}
