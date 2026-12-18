const express = require("express");
const cors = require("cors");
const http = require("dns");
http.setServers(['8.8.8.8', '1.1.1.1'])

const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const registrationRoutes = require("./routes/registrationRoutes");
const bookmarkRoutes = require("./routes/bookmarkRoutes");
const { handleNotFound, handleServerError } = require("./middleware/errorMiddleware");

const app = express();

/**
 * Explicit CORS Whitelist
 *
 * Interview Tip:
 * Instead of using `cors()` with a wide-open wildcard `*`, we explicitly define
 * trusted frontend origins (`CLIENT_URL` plus local Vite dev URLs) and allowed
 * methods/headers so browsers enforce origin security without preflight failures.
 */
const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without an Origin header (e.g. curl, Postman, server-to-server tests)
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

// Parse incoming JSON request bodies cleanly
app.use(express.json());

// Quick liveness route for health checks
app.get("/api/health", (_req, res) => {
  res.status(200).json({ ok: true, service: "eventhub-api" });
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
