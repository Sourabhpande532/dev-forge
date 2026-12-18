const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * DB Helper: Load the authenticated user without exposing their hashed password.
 */
async function findAuthenticatedUserById(userId) {
  return User.findById(userId).select("-password");
}

/**
 * Middleware: `protect`
 * Verifies the Bearer JWT from the `Authorization` header, loads the active
 * user record (excluding `password`), and attaches it to `req.user`.
 * Returns 401 Unauthorized when the token is missing, invalid, or expired.
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Unauthorized: Missing authentication token." });
    }

    const token = authHeader.split(" ")[1];
    if (!token) {
      return res.status(401).json({ message: "Unauthorized: Authentication token is empty." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await findAuthenticatedUserById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: "Unauthorized: User account no longer exists." });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: "Unauthorized: Invalid or expired token." });
  }
}

/**
 * Middleware Factory: `authorizeRole(...allowedRoles)`
 * Implements Role-Based Access Control (RBAC).
 * Example: `authorizeRole("organizer")` blocks Participant requests with HTTP 403 Forbidden.
 */
function authorizeRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized: Authentication required." });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: Only ${allowedRoles.join(" or ")} accounts can access this action.`,
      });
    }

    return next();
  };
}

module.exports = {
  protect,
  authorizeRole,
};
