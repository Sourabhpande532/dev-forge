/**
 * Validate email syntax and ensure a proper domain + TLD (e.g. `.com`, `.in`).
 */
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

export function isValidEmailClient(email) {
  if (!email) return false;
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Format event entry fee consistently: shows "Free" when 0, otherwise ₹ amount.
 */
export function formatFee(fee) {
  const num = Number(fee);
  if (!num || num <= 0) return "Free";
  return `₹${num.toLocaleString("en-IN")}`;
}

/**
 * Format ISO date string into readable calendar format (e.g., "Dec 25, 2026").
 */
export function formatEventDate(dateString) {
  if (!dateString) return "TBA";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return "TBA";
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Convert an ISO date string into `YYYY-MM-DD` for HTML `<input type="date">`.
 */
export function formatDateInputValue(dateString) {
  if (!dateString) return "";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().split("T")[0];
}

/**
 * Check if a date input (`YYYY-MM-DD` or ISO) represents a date strictly in the future.
 */
export function isFutureDateClient(dateString) {
  if (!dateString) return false;
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() > Date.now();
}

/**
 * Clean Tailwind badge classes per event mode.
 */
export function getModeBadgeClass(mode) {
  switch (mode) {
    case "Online":
      return "bg-teal-50 text-teal-700 border border-teal-200";
    case "Hybrid":
      return "bg-amber-50 text-amber-800 border border-amber-200";
    case "Offline":
    default:
      return "bg-slate-100 text-slate-700 border border-slate-200";
  }
}

/**
 * Clean Tailwind badge classes per registration or event status.
 */
export function getStatusBadgeClass(status) {
  switch (status) {
    case "accepted":
    case "active":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "rejected":
      return "bg-rose-50 text-rose-700 border border-rose-200";
    case "archived":
      return "bg-slate-100 text-slate-600 border border-slate-300";
    case "registered":
    default:
      return "bg-amber-50 text-amber-800 border border-amber-200";
  }
}
