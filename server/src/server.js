const dotenv = require("dotenv");
const app = require("./app");
const { connectDatabase } = require("./config/db");

// Load `.env` configuration before reading PORT, MONGO_URI, or JWT_SECRET
dotenv.config();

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

startServer();
