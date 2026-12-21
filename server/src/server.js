// Load `.env` FIRST so app.js reads CLIENT_URL, MONGO_URI, and JWT_SECRET properly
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

// Only start an HTTP listener locally; on Vercel export `app` for serverless execution
if (!process.env.VERCEL) {
  startServer();
}

module.exports = app;