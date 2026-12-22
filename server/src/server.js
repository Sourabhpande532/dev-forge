// Load `.env` configuration FIRST before importing app/config so CORS and env checks see values
require("dotenv").config();

const app = require("./app");
const { connectDatabase } = require("./config/db");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDatabase();
    app.listen(PORT, () => {
      console.log(`EventHub API running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start EventHub server:", error.message);
    process.exit(1);
  }
}

// Only bind a local HTTP port when NOT running inside Vercel serverless runtime
if (!process.env.VERCEL) {
  startServer();
}

module.exports = app;
