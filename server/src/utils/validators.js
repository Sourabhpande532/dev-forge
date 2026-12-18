const mongoose = require("mongoose");

/**
 * Validates that an email has a valid local part, domain, and at least a 2-letter TLD
 * (for example: `.com`, `.in`, `.org`, `.dev`). Rejects missing TLDs like `user@localhost`
 * or malformed double-dots like `user@test..com`.
 */
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

function isValidEmail(email) {
  if (typeof email !== "string") return false;
  return EMAIL_REGEX.test(email.trim());
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

/**
 * Checks whether the provided date represents a valid date strictly in the future.
 * Accepts ISO timestamps or YYYY-MM-DD strings.
 */
function isFutureEventDate(dateInput) {
  if (!dateInput) return false;
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() > Date.now();
}

/**
 * Escapes special RegExp characters in user search queries (e.g. "C++", "Node.js")
 * so MongoDB $regex searches never fail or behave unexpectedly.
 */
function escapeRegex(value = "") {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Normalizes comma-separated strings or string arrays into clean, deduplicated tags.
 */
function normalizeTags(rawTags) {
  const sourceList = Array.isArray(rawTags)
    ? rawTags
    : typeof rawTags === "string"
      ? rawTags.split(",")
      : [];

  const cleaned = sourceList
    .map((tag) => String(tag).trim())
    .filter(Boolean);

  return [...new Set(cleaned)];
}

module.exports = {
  EMAIL_REGEX,
  isValidEmail,
  isValidObjectId,
  isFutureEventDate,
  escapeRegex,
  normalizeTags,
};
