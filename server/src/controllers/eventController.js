const { Event, EVENT_CATEGORIES, EVENT_MODES, EVENT_STATUSES } = require("../models/Event");
const { Registration } = require("../models/Registration");
const {
  isValidObjectId,
  isFutureEventDate,
  escapeRegex,
  normalizeTags,
} = require("../utils/validators");

// ============================================================================
// Separated DB Helper Functions (Verb-First Naming)
// ============================================================================

/**
 * Translate query string filters (`search`, `category`, `mode`, `maxFee`)
 * into a safe Mongoose query object.
 */
function buildEventFilterQuery(queryParams = {}) {
  const { search, category, mode, maxFee } = queryParams;
  const filter = { status: "active" };

  if (search && String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), "i");
    // Search across title, hostName, and tags array elements simultaneously
    filter.$or = [{ title: regex }, { hostName: regex }, { tags: regex }];
  }

  if (category && EVENT_CATEGORIES.includes(category)) {
    filter.category = category;
  }

  if (mode && EVENT_MODES.includes(mode)) {
    filter.mode = mode;
  }

  // Note: Check against empty string/undefined explicitly so maxFee=0 (Free Only) works!
  if (maxFee !== undefined && maxFee !== "") {
    const numericFee = Number(maxFee);
    if (!Number.isNaN(numericFee) && numericFee >= 0) {
      filter.fee = { $lte: numericFee };
    }
  }

  return filter;
}

/**
 * Map UI sort dropdown keys to MongoDB sort orders.
 */
function buildEventSortOption(sortKey = "latest") {
  switch (sortKey) {
    case "fee-asc":
      return { fee: 1, createdAt: -1 };
    case "fee-desc":
      return { fee: -1, createdAt: -1 };
    case "latest":
    default:
      return { createdAt: -1 };
  }
}

/**
 * Fetch active public events matching the constructed filter and sort order.
 * Populates only `name` and `organization` on `createdBy` so user emails/passwords stay private.
 */
async function findEventsByFilter(filter, sortOption) {
  return Event.find(filter)
    .populate("createdBy", "name organization")
    .sort(sortOption);
}

/**
 * Fetch all events authored by an organizer along with registration count statistics.
 */
async function findOrganizerEventsWithStats(organizerId) {
  const events = await Event.find({ createdBy: organizerId })
    .populate("createdBy", "name organization")
    .sort({ createdAt: -1 })
    .lean();

  const eventIds = events.map((ev) => ev._id);

  // Aggregate registration counts in one query instead of querying per event
  const counts = await Registration.aggregate([
    { $match: { event: { $in: eventIds } } },
    {
      $group: {
        _id: "$event",
        totalRegistrations: { $sum: 1 },
        acceptedCount: {
          $sum: { $cond: [{ $eq: ["$status", "accepted"] }, 1, 0] },
        },
        pendingCount: {
          $sum: { $cond: [{ $eq: ["$status", "registered"] }, 1, 0] },
        },
      },
    },
  ]);

  const countMap = new Map(counts.map((item) => [item._id.toString(), item]));

  const enrichedEvents = events.map((ev) => {
    const stats = countMap.get(ev._id.toString()) || {
      totalRegistrations: 0,
      acceptedCount: 0,
      pendingCount: 0,
    };
    return {
      ...ev,
      registrationCount: stats.totalRegistrations,
      acceptedCount: stats.acceptedCount,
      pendingCount: stats.pendingCount,
    };
  });

  const summary = {
    activeEvents: enrichedEvents.filter((ev) => ev.status === "active").length,
    archivedEvents: enrichedEvents.filter((ev) => ev.status === "archived").length,
    totalRegistrations: enrichedEvents.reduce((sum, ev) => sum + ev.registrationCount, 0),
  };

  return { events: enrichedEvents, summary };
}

/**
 * Find one event by ObjectId and populate safe organizer metadata.
 */
async function findEventByIdWithHost(eventId) {
  return Event.findById(eventId).populate("createdBy", "name organization");
}

/**
 * Insert a new Event document and return it populated with host details.
 */
async function createNewEvent(eventPayload) {
  const created = await Event.create(eventPayload);
  return created.populate("createdBy", "name organization");
}

/**
 * Apply validated updates to an existing Event document and persist changes.
 */
async function updateEventRecord(eventDoc, updates) {
  const allowedFields = [
    "title",
    "description",
    "hostName",
    "category",
    "mode",
    "location",
    "fee",
    "tags",
    "eventDate",
    "status",
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      eventDoc[field] = updates[field];
    }
  }

  await eventDoc.save();
  return eventDoc.populate("createdBy", "name organization");
}

// ============================================================================
// Thin Express Controllers
// ============================================================================

/**
 * GET /api/events
 * Public discovery endpoint supporting search, filters, and sorting.
 */
async function listEvents(req, res, next) {
  try {
    const filter = buildEventFilterQuery(req.query);
    const sortOption = buildEventSortOption(req.query.sort);
    const events = await findEventsByFilter(filter, sortOption);

    return res.status(200).json({
      events,
      total: events.length,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/events/my
 * Organizer-only route returning all events created by the logged-in organizer
 * along with aggregate dashboard counts.
 */
async function listMyEvents(req, res, next) {
  try {
    const data = await findOrganizerEventsWithStats(req.user._id);
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/events/:id
 * Public endpoint returning full details for a single event.
 */
async function getEventDetails(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }

    const event = await findEventByIdWithHost(id);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    return res.status(200).json({ event });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/events
 * Organizer-only endpoint creating a new event after validating fee >= 0 and future eventDate.
 */
async function createEvent(req, res, next) {
  try {
    const {
      title,
      description,
      hostName,
      category,
      mode,
      location,
      fee = 0,
      tags = [],
      eventDate,
    } = req.body;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !hostName?.trim() ||
      !category ||
      !mode ||
      !location?.trim() ||
      !eventDate
    ) {
      return res.status(400).json({ message: "Please complete all required event fields." });
    }

    if (!EVENT_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid category selected." });
    }

    if (!EVENT_MODES.includes(mode)) {
      return res.status(400).json({ message: "Invalid event mode selected." });
    }

    const numericFee = Number(fee);
    if (Number.isNaN(numericFee) || numericFee < 0) {
      return res.status(400).json({ message: "Event fee must be 0 or greater." });
    }

    if (!isFutureEventDate(eventDate)) {
      return res.status(400).json({
        message: "Event date cannot be in the past. Please choose a future date.",
      });
    }

    const createdEvent = await createNewEvent({
      title: title.trim(),
      description: description.trim(),
      hostName: hostName.trim(),
      category,
      mode,
      location: location.trim(),
      fee: numericFee,
      tags: normalizeTags(tags),
      eventDate: new Date(eventDate),
      createdBy: req.user._id,
    });

    return res.status(201).json({
      message: "Event published successfully.",
      event: createdEvent,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/events/:id
 * Organizer-only endpoint verifying ownership (`createdBy === req.user._id`)
 * before applying updates or archiving.
 */
async function updateEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }

    const existingEvent = await Event.findById(id);
    if (!existingEvent) {
      return res.status(404).json({ message: "Event not found." });
    }

    // Ownership Guard: Block a different organizer from modifying another organizer's event
    if (existingEvent.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Forbidden: You can only edit or archive events you created.",
      });
    }

    const updates = {};
    const {
      title,
      description,
      hostName,
      category,
      mode,
      location,
      fee,
      tags,
      eventDate,
      status,
    } = req.body;

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ message: "Title cannot be empty." });
      }
      updates.title = String(title).trim();
    }

    if (description !== undefined) {
      if (!String(description).trim()) {
        return res.status(400).json({ message: "Description cannot be empty." });
      }
      updates.description = String(description).trim();
    }

    if (hostName !== undefined) {
      if (!String(hostName).trim()) {
        return res.status(400).json({ message: "Host name cannot be empty." });
      }
      updates.hostName = String(hostName).trim();
    }

    if (category !== undefined) {
      if (!EVENT_CATEGORIES.includes(category)) {
        return res.status(400).json({ message: "Invalid category selected." });
      }
      updates.category = category;
    }

    if (mode !== undefined) {
      if (!EVENT_MODES.includes(mode)) {
        return res.status(400).json({ message: "Invalid event mode selected." });
      }
      updates.mode = mode;
    }

    if (location !== undefined) {
      if (!String(location).trim()) {
        return res.status(400).json({ message: "Location cannot be empty." });
      }
      updates.location = String(location).trim();
    }

    if (fee !== undefined) {
      const numericFee = Number(fee);
      if (Number.isNaN(numericFee) || numericFee < 0) {
        return res.status(400).json({ message: "Event fee must be 0 or greater." });
      }
      updates.fee = numericFee;
    }

    if (tags !== undefined) {
      updates.tags = normalizeTags(tags);
    }

    if (eventDate !== undefined) {
      if (!isFutureEventDate(eventDate)) {
        return res.status(400).json({
          message: "Event date cannot be in the past. Please choose a future date.",
        });
      }
      updates.eventDate = new Date(eventDate);
    }

    if (status !== undefined) {
      if (!EVENT_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Status must be active or archived." });
      }
      updates.status = status;
    }

    const updatedEvent = await updateEventRecord(existingEvent, updates);
    return res.status(200).json({
      message: "Event updated successfully.",
      event: updatedEvent,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listEvents,
  listMyEvents,
  getEventDetails,
  createEvent,
  updateEvent,
};
