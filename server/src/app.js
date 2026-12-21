const express = require("express");
const cors = require("cors");

// Only override DNS on local dev if needed — never override Vercel's container DNS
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

// Strip accidental trailing slash from CLIENT_URL (Origin headers never have one)
const clientOrigin = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.trim().replace(/\/$/, "")
  : null;

const allowedOrigins = [
  clientOrigin,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked: Origin ${origin} is not allowed.`));
    },
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

app.use(express.json());

// Quick root + liveness routes (respond immediately without waiting on DB)
app.get("/", (_req, res) => {
  res.status(200).json({ ok: true, service: "eventhub-api", health: "/api/health" });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    ok: true,
    service: "eventhub-api",
    hasMongoUri: Boolean(process.env.MONGO_URI),
    dbState: require("mongoose").connection.readyState,
  });
});

// Ensure MongoDB is connected before any database-backed API route runs (Vercel fix)
app.use("/api", async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    console.error("Database connection error:", error.message);
    return res.status(500).json({
      message: "Database connection failed.",
      error: error.message,
    });
  }
});

// Mount MVC API routers
app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/registrations", registrationRoutes);
app.use("/api/bookmarks", bookmarkRoutes);

// Catch unmatched routes & centralized runtime errors
app.use(handleNotFound);
app.use(handleServerError);

module.exports = app;