/**
 * 404 Not Found middleware for unmatched API routes.
 */
function handleNotFound(req, res) {
  return res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

/**
 * Centralized Express error-handling middleware.
 * Normalizes Mongoose validation errors, duplicate-key errors, and unexpected failures
 * into clean JSON responses without leaking internal stack traces in production.
 */
function handleServerError(err, _req, res, _next) {
  if (err.name === "ValidationError") {
    const firstMessage = Object.values(err.errors)
      .map((item) => item.message)
      .join(", ");
    return res.status(400).json({ message: firstMessage || "Validation failed." });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: "Duplicate record violates unique constraint." });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid resource identifier format." });
  }

  if (err.message && err.message.startsWith("CORS blocked")) {
    return res.status(403).json({ message: err.message });
  }

  console.error("Unhandled server error:", err);
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    message: err.message || "Internal server error.",
  });
}

module.exports = {
  handleNotFound,
  handleServerError,
};
