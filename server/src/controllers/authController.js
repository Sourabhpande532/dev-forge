const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { isValidEmail } = require("../utils/validators");

// ============================================================================
// Separated DB Helper Functions (Verb-First Naming)
// ============================================================================

/**
 * Look up a user by normalized email.
 * `includePassword` is true ONLY during login verification; everywhere else
 * we explicitly exclude the password hash with `.select("-password")`.
 */
async function findUserByEmail(email, includePassword = false) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const query = User.findOne({ email: normalizedEmail });
  return includePassword ? query.select("+password") : query.select("-password");
}

/**
 * Fetch an authenticated user safely without exposing `password`.
 */
async function findSafeUserById(userId) {
  return User.findById(userId).select("-password");
}

/**
 * Persist a new User document (password is hashed by the Mongoose pre-save hook).
 */
async function createNewUser({ name, email, password, role, organization }) {
  const user = await User.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
    role,
    organization: organization ? organization.trim() : "",
  });

  // Re-fetch or format without password so the hash never leaves the server
  return formatSafeUser(user);
}

/**
 * Sign a short payload JWT containing only the user id and role.
 */
function generateAuthToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

/**
 * Build a sanitized public user object guaranteed to omit `password`.
 */
function formatSafeUser(userDoc) {
  return {
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    organization: userDoc.organization || "",
    bookmarks: userDoc.bookmarks || [],
    createdAt: userDoc.createdAt,
  };
}

// ============================================================================
// Thin Express Controllers
// ============================================================================

/**
 * POST /api/auth/register
 * Public route supporting both Participant and Organizer signups.
 */
async function registerUser(req, res, next) {
  try {
    const { name, email, password, role = "participant", organization = "" } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Full name is required." });
    }

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({
        message: "Please provide a valid email address with a domain (e.g. name@example.com).",
      });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long." });
    }

    if (!["participant", "organizer"].includes(role)) {
      return res.status(400).json({ message: "Role must be either participant or organizer." });
    }

    const existingUser = await findUserByEmail(email, false);
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    const safeUser = await createNewUser({ name, email, password, role, organization });
    const token = generateAuthToken(safeUser);

    return res.status(201).json({
      message: "Account created successfully.",
      token,
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/login
 * Public route authenticating an existing user via email + password.
 */
async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await findUserByEmail(email, true);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const safeUser = formatSafeUser(user);
    const token = generateAuthToken(safeUser);

    return res.status(200).json({
      message: "Logged in successfully.",
      token,
      user: safeUser,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/me
 * Protected route returning the currently authenticated user's safe profile.
 */
async function getCurrentUser(req, res, next) {
  try {
    const user = await findSafeUserById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User account not found." });
    }

    return res.status(200).json({ user: formatSafeUser(user) });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
};
