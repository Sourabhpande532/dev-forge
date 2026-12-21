const mongoose = require("mongoose");

let cachedConnection = null;
let connectionPromise = null;

async function connectDatabase(mongoUri = process.env.MONGO_URI) {
  if (!mongoUri) {
    throw new Error("MONGO_URI is missing in environment configuration.");
  }

  // Reuse an already-open Mongoose connection across Vercel warm invocations
  if (mongoose.connection.readyState === 1 && cachedConnection) {
    return cachedConnection;
  }

  mongoose.set("strictQuery", true);

  // Share a single in-flight connection promise across parallel cold-start requests
  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      })
      .then((conn) => {
        cachedConnection = conn;
        console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        return conn;
      })
      .catch((error) => {
        // Reset so the next request can retry cleanly after a transient failure
        connectionPromise = null;
        throw error;
      });
  }

  return connectionPromise;
}

module.exports = { connectDatabase };