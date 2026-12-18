const express = require("express");
const { toggleBookmark, listMyBookmarks } = require("../controllers/bookmarkController");
const { protect, authorizeRole } = require("../middleware/authMiddleware");

const router = express.Router();

// Participant-only bookmark endpoints (Organizers receive 403 Forbidden)
router.get("/", protect, authorizeRole("participant"), listMyBookmarks);
router.post("/:eventId", protect, authorizeRole("participant"), toggleBookmark);

module.exports = router;
