const express = require("express");
const {
  listEvents,
  listMyEvents,
  getEventDetails,
  createEvent,
  updateEvent,
} = require("../controllers/eventController");
const { protect, authorizeRole } = require("../middleware/authMiddleware");

const router = express.Router();

// Public discovery routes
router.get("/", listEvents);

// Organizer dashboard listing MUST appear before `/:id` so "my" is not treated as an ObjectId
router.get("/my", protect, authorizeRole("organizer"), listMyEvents);

// Single event detail route (Public)
router.get("/:id", getEventDetails);

// Organizer-only creation & editing (Participant receives 403 Forbidden)
router.post("/", protect, authorizeRole("organizer"), createEvent);
router.patch("/:id", protect, authorizeRole("organizer"), updateEvent);

module.exports = router;
