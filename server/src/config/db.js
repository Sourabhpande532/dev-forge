const mongoose = require("mongoose");

/**
 * Global connection cache for serverless environments (e.g. Vercel).
 * Reusing both the resolved connection and the in-flight connection promise
 * prevents opening duplicate sockets on warm invocations or concurrent requests.
 */
const globalCache = globalThis.__eventhubMongoose || {
  conn: null,
  promise: null,
};
globalThis.__eventhubMongoose = globalCache;

/**
 * Connect the Express application to MongoDB using Mongoose.
 *
 * Interview Tip:
 * Keeping database connection logic isolated in `config/db.js` with a shared
 * in-flight promise ensures serverless functions connect before queries run
 * without exhausting MongoDB Atlas connection limits.
 */
async function connectDatabase(mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI) {
  if (!mongoUri) {
    throw new Error("MONGO_URI is missing in environment configuration.");
  }

  // Reuse existing healthy connection
  if (globalCache.conn && mongoose.connection.readyState === 1) {
    return globalCache.conn;
  }

  // Mongoose 8 enables strictQuery=true by default; setting it explicitly
  // documents that unknown filter keys are stripped safely.
  mongoose.set("strictQuery", true);

  if (!globalCache.promise) {
    globalCache.promise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      })
      .then((connection) => {
        console.log(
          `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
        );
        return connection;
      })
      .catch((error) => {
        // Reset promise so subsequent requests can retry after transient errors
        globalCache.promise = null;
        throw error;
      });
  }

  globalCache.conn = await globalCache.promise;
  return globalCache.conn;
}

module.exports = { connectDatabase };
