const mongoose = require("mongoose");

const EVENT_CATEGORIES = ["Frontend", "Backend", "AI", "DevOps"];
const EVENT_MODES = ["Online", "Offline", "Hybrid"];
const EVENT_STATUSES = ["active", "archived"];

/**
 * Event Schema
 *
 * Represents a tech meetup, workshop, or conference published by an Organizer.
 * `createdBy` tracks ownership so only the authoring Organizer can edit, archive,
 * or manage attendees for this event.
 */
const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [140, "Title cannot exceed 140 characters"],
    },
    description: {
      type: String,
      required: [true, "Event description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [3000, "Description cannot exceed 3000 characters"],
    },
    hostName: {
      type: String,
      required: [true, "Host name is required"],
      trim: true,
      maxlength: [100, "Host name cannot exceed 100 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: EVENT_CATEGORIES,
        message: "Category must be one of Frontend, Backend, AI, or DevOps",
      },
    },
    mode: {
      type: String,
      required: [true, "Mode is required"],
      enum: {
        values: EVENT_MODES,
        message: "Mode must be Online, Offline, or Hybrid",
      },
    },
    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      maxlength: [160, "Location cannot exceed 160 characters"],
    },
    fee: {
      type: Number,
      required: true,
      min: [0, "Event fee cannot be negative"],
      default: 0,
    },
    tags: {
      type: [String],
      default: [],
    },
    eventDate: {
      type: Date,
      required: [true, "Event date is required"],
    },
    status: {
      type: String,
      enum: EVENT_STATUSES,
      default: "active",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = {
  Event: mongoose.model("Event", eventSchema),
  EVENT_CATEGORIES,
  EVENT_MODES,
  EVENT_STATUSES,
};
