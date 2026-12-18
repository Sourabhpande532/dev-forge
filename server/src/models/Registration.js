const mongoose = require("mongoose");

const REGISTRATION_STATUSES = ["registered", "accepted", "rejected"];

/**
 * Registration Schema
 *
 * Links a Participant (`User`) to an `Event` with an approval lifecycle
 * (`registered` -> `accepted` | `rejected`).
 * The compound unique index `{ event: 1, participant: 1 }` guarantees at the
 * database level that a participant cannot create duplicate registrations even
 * under concurrent requests.
 */
const registrationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    participant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: {
        values: REGISTRATION_STATUSES,
        message: "Status must be registered, accepted, or rejected",
      },
      default: "registered",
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

// Prevent duplicate event registrations for the same participant
registrationSchema.index({ event: 1, participant: 1 }, { unique: true });

module.exports = {
  Registration: mongoose.model("Registration", registrationSchema),
  REGISTRATION_STATUSES,
};
