const express = require("express");
const { registerUser, loginUser, getCurrentUser } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Public authentication endpoints
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected profile check (attaches req.user via JWT verification)
router.get("/me", protect, getCurrentUser);

module.exports = router;
