const mongoose = require("mongoose");

/**
 * Connect the Express application to MongoDB using Mongoose.
 *
 * Interview Tip:
 * Keeping database connection logic isolated in `config/db.js` keeps
 * `server.js` focused on startup orchestration and lets tests pass custom
 * URIs cleanly without duplicating connection handling.
 */
async function connectDatabase(mongoUri = process.env.MONGO_URI) {
  if (!mongoUri) {
    throw new Error("MONGO_URI is missing in environment configuration.");
  }

  // Mongoose 8 enables strictQuery=true by default; setting it explicitly
  // documents that unknown filter keys are stripped safely.
  mongoose.set("strictQuery", true);

  const connection = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`);
  return connection;
}

module.exports = { connectDatabase };
