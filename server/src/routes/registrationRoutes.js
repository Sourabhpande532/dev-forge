const express = require("express");
const {
  registerForEvent,
  withdrawRegistration,
  listMyRegistrations,
  listEventAttendees,
  updateRegistrationStatus,
} = require("../controllers/registrationController");
const { protect, authorizeRole } = require("../middleware/authMiddleware");

const router = express.Router();

// Participant-only registration management
router.get("/my", protect, authorizeRole("participant"), listMyRegistrations);
router.post("/:eventId", protect, authorizeRole("participant"), registerForEvent);
router.delete("/:eventId", protect, authorizeRole("participant"), withdrawRegistration);

// Organizer-only attendee management (ownership verified inside controller)
router.get("/event/:eventId", protect, authorizeRole("organizer"), listEventAttendees);
router.patch("/:regId/status", protect, authorizeRole("organizer"), updateRegistrationStatus);

module.exports = router;
