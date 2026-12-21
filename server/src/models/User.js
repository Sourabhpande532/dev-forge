const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { EMAIL_REGEX } = require("../utils/validators");

/**
 * User Schema
 *
 * Interview Highlights:
 * 1. `password` has `select: false` so ordinary queries do not return password hashes.
 *    We STILL call `.select("-password")` explicitly in controllers and strip `password`
 *    in `toJSON` for defense-in-depth (e.g., right after `User.create()`).
 * 2. `role` enforces RBAC between `"participant"` and `"organizer"`.
 * 3. `bookmarks` stores ObjectIds referencing Event documents for fast participant saves.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        EMAIL_REGEX,
        "Please provide a valid email address (e.g. name@domain.com)",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ["participant", "organizer"],
        message: "Role must be either participant or organizer",
      },
      default: "participant",
      required: true,
    },
    organization: {
      type: String,
      trim: true,
      maxlength: [100, "Organization name cannot exceed 100 characters"],
      default: "",
    },
    bookmarks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Hash plaintext passwords automatically before persisting changes
userSchema.pre("save", async function hashPasswordBeforeSave() {
  if (!this.isModified("password")) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare incoming plaintext login password with the stored bcrypt hash
userSchema.methods.comparePassword = async function comparePassword(
  candidatePassword,
) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
