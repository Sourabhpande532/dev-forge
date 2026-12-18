const User = require("../models/User");
const { Event } = require("../models/Event");
const { isValidObjectId } = require("../utils/validators");

// ============================================================================
// Separated DB Helper Functions (Verb-First Naming)
// ============================================================================

/**
 * Verify that an event exists before bookmarking.
 */
async function findBookmarkTargetEvent(eventId) {
  return Event.findById(eventId).select("_id title");
}

/**
 * Load the participant document safely without password.
 */
async function findParticipantUserSafe(userId) {
  return User.findById(userId).select("-password");
}

/**
 * Add or remove `eventId` in the user's `bookmarks` array and return updated state.
 */
async function toggleUserBookmarkRecord(userDoc, eventId) {
  const alreadySaved = userDoc.bookmarks.some((id) => id.toString() === eventId);

  if (alreadySaved) {
    userDoc.bookmarks = userDoc.bookmarks.filter((id) => id.toString() !== eventId);
  } else {
    userDoc.bookmarks.push(eventId);
  }

  await userDoc.save();
  return !alreadySaved;
}

/**
 * Fetch the participant's bookmarked events populated with safe host info.
 */
async function findPopulatedBookmarksForUser(userId) {
  const user = await User.findById(userId)
    .select("bookmarks")
    .populate({
      path: "bookmarks",
      populate: { path: "createdBy", select: "name organization" },
    });

  // Filter out null entries if a referenced event were ever removed
  return (user?.bookmarks || []).filter(Boolean);
}

// ============================================================================
// Thin Express Controllers
// ============================================================================

/**
 * POST /api/bookmarks/:eventId
 * Participant-only endpoint toggling an event in `User.bookmarks`.
 */
async function toggleBookmark(req, res, next) {
  try {
    const { eventId } = req.params;
    if (!isValidObjectId(eventId)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }

    const eventExists = await findBookmarkTargetEvent(eventId);
    if (!eventExists) {
      return res.status(404).json({ message: "Event not found." });
    }

    const user = await findParticipantUserSafe(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    const bookmarked = await toggleUserBookmarkRecord(user, eventId);
    const bookmarks = await findPopulatedBookmarksForUser(req.user._id);

    return res.status(200).json({
      message: bookmarked ? "Event added to bookmarks." : "Event removed from bookmarks.",
      bookmarked,
      bookmarkIds: user.bookmarks.map((id) => id.toString()),
      bookmarks,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/bookmarks
 * Participant-only endpoint returning all saved events for the Bookmarks tab.
 */
async function listMyBookmarks(req, res, next) {
  try {
    const bookmarks = await findPopulatedBookmarksForUser(req.user._id);
    return res.status(200).json({
      bookmarks,
      bookmarkIds: bookmarks.map((event) => event._id.toString()),
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  toggleBookmark,
  listMyBookmarks,
};
