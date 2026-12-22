const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

// Only override DNS servers locally when needed (never in Vercel / production)
if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
  const dns = require("dns");
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const { connectDatabase } = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const registrationRoutes = require("./routes/registrationRoutes");
const bookmarkRoutes = require("./routes/bookmarkRoutes");
const { handleNotFound, handleServerError } = require("./middleware/errorMiddleware");

const app = express();

function normalizeOrigin(origin) {
  return typeof origin === "string" ? origin.trim().replace(/\/+$/, "") : "";
}

/**
 * Explicit CORS Whitelist
 *
 * Interview Tip:
 * Instead of using `cors()` with a wide-open wildcard `*`, we explicitly define
 * trusted frontend origins (`CLIENT_URL` with trailing slash stripped, plus local
 * Vite dev URLs) and allowed methods/headers so browsers enforce origin security.
 */
const allowedOrigins = [
  normalizeOrigin(process.env.CLIENT_URL),
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header (e.g. curl, Postman, server-to-server tests)
      if (!origin || allowedOrigins.includes(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked: Origin ${origin} is not allowed.`));
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// Parse incoming JSON request bodies cleanly
app.use(express.json());

// Safe root and health endpoints (never leak secrets or URI values)
function buildHealthPayload() {
  return {
    ok: true,
    service: "eventhub-api",
    hasMongoUri: Boolean(process.env.MONGO_URI || process.env.MONGODB_URI),
    dbState: mongoose.connection.readyState,
  };
}

app.get("/", (_req, res) => {
  res.status(200).json(buildHealthPayload());
});

app.get("/api/health", async (_req, res) => {
  const hasMongoUri = Boolean(process.env.MONGO_URI || process.env.MONGODB_URI);
  if (hasMongoUri && mongoose.connection.readyState !== 1) {
    try {
      await connectDatabase();
    } catch (_error) {
      // Report dbState cleanly without leaking connection strings or credentials
    }
  }
  res.status(200).json(buildHealthPayload());
});

// Ensure Mongoose is connected before any DB-backed API route runs (critical for Vercel serverless)
async function ensureDatabaseConnection(_req, res, next) {
  try {
    await connectDatabase();
    return next();
  } catch (error) {
    console.error("Database connection error:", error.message);
    return res.status(503).json({
      message: "Database connection unavailable. Please try again shortly.",
    });
  }
}

// Mount MVC API routers behind the cached DB connection guard
app.use("/api/auth", ensureDatabaseConnection, authRoutes);
app.use("/api/events", ensureDatabaseConnection, eventRoutes);
app.use("/api/registrations", ensureDatabaseConnection, registrationRoutes);
app.use("/api/bookmarks", ensureDatabaseConnection, bookmarkRoutes);

// Catch unmatched routes & centralized runtime errors
app.use(handleNotFound);
app.use(handleServerError);

module.exports = app;
