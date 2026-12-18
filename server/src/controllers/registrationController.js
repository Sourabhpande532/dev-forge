const { Event } = require("../models/Event");
const { Registration } = require("../models/Registration");
const { isValidObjectId } = require("../utils/validators");

// ============================================================================
// Separated DB Helper Functions (Verb-First Naming)
// ============================================================================

/**
 * Look up an event by id to verify existence and ownership.
 */
async function findEventRecordById(eventId) {
  return Event.findById(eventId);
}

/**
 * Check if a participant already registered for a specific event.
 */
async function findExistingRegistration(eventId, participantId) {
  return Registration.findOne({ event: eventId, participant: participantId });
}

/**
 * Create a new Registration record and populate safe event details.
 */
async function createNewRegistration(eventId, participantId) {
  const registration = await Registration.create({
    event: eventId,
    participant: participantId,
    status: "registered",
  });

  return registration.populate({
    path: "event",
    populate: { path: "createdBy", select: "name organization" },
  });
}

/**
 * Delete a participant's registration for an event (withdraw action).
 */
async function deleteRegistrationRecord(eventId, participantId) {
  return Registration.findOneAndDelete({
    event: eventId,
    participant: participantId,
  });
}

/**
 * Fetch all registrations belonging to the authenticated participant.
 */
async function findParticipantRegistrations(participantId) {
  return Registration.find({ participant: participantId })
    .populate({
      path: "event",
      populate: { path: "createdBy", select: "name organization" },
    })
    .sort({ createdAt: -1 });
}

/**
 * Fetch all attendee registrations for a single event.
 * Explicitly selects only `name`, `email`, and `role` on the participant (NEVER `password`).
 */
async function findEventAttendees(eventId) {
  return Registration.find({ event: eventId })
    .populate("participant", "name email role")
    .sort({ createdAt: -1 });
}

/**
 * Load a single registration along with its parent event (for owner authorization)
 * and safe participant fields.
 */
async function findRegistrationWithEvent(regId) {
  return Registration.findById(regId)
    .populate("event")
    .populate("participant", "name email role");
}

/**
 * Persist an updated attendee status (`accepted` or `rejected`).
 */
async function updateRegistrationStatusRecord(registrationDoc, status) {
  registrationDoc.status = status;
  await registrationDoc.save();
  return registrationDoc;
}

// ============================================================================
// Thin Express Controllers
// ============================================================================

/**
 * POST /api/registrations/:eventId
 * Participant-only endpoint registering the logged-in participant for an active event.
 */
async function registerForEvent(req, res, next) {
  try {
    const { eventId } = req.params;
    if (!isValidObjectId(eventId)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }

    const event = await findEventRecordById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    if (event.status !== "active") {
      return res.status(400).json({ message: "Registrations are closed for archived events." });
    }

    const existing = await findExistingRegistration(eventId, req.user._id);
    if (existing) {
      return res.status(400).json({ message: "You are already registered for this event." });
    }

    const registration = await createNewRegistration(eventId, req.user._id);
    return res.status(201).json({
      message: "Successfully registered for the event.",
      registration,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/registrations/:eventId
 * Participant-only endpoint withdrawing the participant's registration for `:eventId`.
 */
async function withdrawRegistration(req, res, next) {
  try {
    const { eventId } = req.params;
    if (!isValidObjectId(eventId)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }

    const deleted = await deleteRegistrationRecord(eventId, req.user._id);
    if (!deleted) {
      return res.status(404).json({ message: "No registration found for this event." });
    }

    return res.status(200).json({
      message: "Registration withdrawn successfully.",
      eventId,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/registrations/my
 * Participant-only endpoint returning all events the logged-in participant registered for.
 */
async function listMyRegistrations(req, res, next) {
  try {
    const registrations = await findParticipantRegistrations(req.user._id);
    return res.status(200).json({ registrations });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/registrations/event/:eventId
 * Organizer-only endpoint verifying ownership of `:eventId` before listing attendees.
 */
async function listEventAttendees(req, res, next) {
  try {
    const { eventId } = req.params;
    if (!isValidObjectId(eventId)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }

    const event = await findEventRecordById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // Ownership Guard: Block a different organizer from viewing another organizer's attendees
    if (event.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Forbidden: You can only view attendees for your own events.",
      });
    }

    const attendees = await findEventAttendees(eventId);
    return res.status(200).json({
      eventId: event._id,
      eventTitle: event.title,
      attendees,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/registrations/:regId/status
 * Organizer-only endpoint accepting or rejecting an attendee after verifying event ownership.
 */
async function updateRegistrationStatus(req, res, next) {
  try {
    const { regId } = req.params;
    const { status } = req.body;

    if (!isValidObjectId(regId)) {
      return res.status(400).json({ message: "Invalid registration ID format." });
    }

    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be either accepted or rejected." });
    }

    const registration = await findRegistrationWithEvent(regId);
    if (!registration) {
      return res.status(404).json({ message: "Registration record not found." });
    }

    // Ownership Guard: Verify the organizer owns the parent event
    if (!registration.event || registration.event.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Forbidden: Only the event organizer can manage attendee statuses.",
      });
    }

    const updated = await updateRegistrationStatusRecord(registration, status);
    return res.status(200).json({
      message: `Attendee marked as ${status}.`,
      registration: updated,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  registerForEvent,
  withdrawRegistration,
  listMyRegistrations,
  listEventAttendees,
  updateRegistrationStatus,
};
