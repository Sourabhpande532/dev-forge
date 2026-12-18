import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaArrowLeft } from "react-icons/fa";
import {
  clearSelectedEvent,
  createNewEvent,
  fetchEventById,
  updateExistingEvent,
} from "../store/slices/eventsSlice";
import { formatDateInputValue, formatFee, isFutureDateClient } from "../utils/formatters";
import { ErrorBanner, LoadingSpinner } from "../components/StatusStates";

const CATEGORIES = ["Frontend", "Backend", "AI", "DevOps"];
const MODES = ["Online", "Offline", "Hybrid"];

/**
 * Create / Edit Event Form (`/create-event` and `/edit-event/:id`)
 * Restricted to Organizer accounts.
 * Enforces:
 * - Required fields
 * - `fee >= 0` (displays "Free" preview when 0)
 * - `eventDate` strictly in the future (inline error when past date is entered)
 * - Ownership check in Edit mode (displays 403 block if wrong organizer navigates here)
 */
export default function EventFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);
  const { selectedEvent, detailLoading, detailError, submitting, error } = useSelector(
    (state) => state.events
  );

  const [formData, setFormData] = useState({
    title: "",
    hostName: user?.organization || user?.name || "",
    category: "Frontend",
    mode: "Online",
    location: "",
    fee: "0",
    eventDate: "",
    tagsInput: "",
    description: "",
  });
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (isEditMode) {
      dispatch(fetchEventById(id));
    }
    return () => {
      dispatch(clearSelectedEvent());
    };
  }, [dispatch, id, isEditMode]);

  // Populate fields once existing event arrives in edit mode
  useEffect(() => {
    if (isEditMode && selectedEvent) {
      setFormData({
        title: selectedEvent.title || "",
        hostName: selectedEvent.hostName || "",
        category: selectedEvent.category || "Frontend",
        mode: selectedEvent.mode || "Online",
        location: selectedEvent.location || "",
        fee: String(selectedEvent.fee ?? 0),
        eventDate: formatDateInputValue(selectedEvent.eventDate),
        tagsInput: (selectedEvent.tags || []).join(", "),
        description: selectedEvent.description || "",
      });
    }
  }, [isEditMode, selectedEvent]);

  function handleChange(field, value) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setValidationError("");

    if (
      !formData.title.trim() ||
      !formData.hostName.trim() ||
      !formData.location.trim() ||
      !formData.description.trim() ||
      !formData.eventDate
    ) {
      setValidationError("Please complete all required fields.");
      return;
    }

    if (formData.title.trim().length < 3) {
      setValidationError("Event title must be at least 3 characters.");
      return;
    }

    if (formData.description.trim().length < 10) {
      setValidationError("Description must be at least 10 characters.");
      return;
    }

    const numericFee = Number(formData.fee);
    if (Number.isNaN(numericFee) || numericFee < 0) {
      setValidationError("Event fee cannot be negative. Enter 0 for a Free event.");
      return;
    }

    if (!isFutureDateClient(formData.eventDate)) {
      setValidationError("Event date cannot be in the past. Please choose a future date.");
      return;
    }

    const payload = {
      title: formData.title.trim(),
      hostName: formData.hostName.trim(),
      category: formData.category,
      mode: formData.mode,
      location: formData.location.trim(),
      fee: numericFee,
      eventDate: formData.eventDate,
      tags: formData.tagsInput
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      description: formData.description.trim(),
    };

    if (isEditMode) {
      const result = await dispatch(updateExistingEvent({ eventId: id, updates: payload }));
      if (updateExistingEvent.fulfilled.match(result)) {
        navigate("/dashboard");
      }
    } else {
      const result = await dispatch(createNewEvent(payload));
      if (createNewEvent.fulfilled.match(result)) {
        navigate("/dashboard");
      }
    }
  }

  if (isEditMode && detailLoading) {
    return <LoadingSpinner label="Loading event for editing..." />;
  }

  if (isEditMode && detailError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <ErrorBanner message={detailError} />
      </div>
    );
  }

  // Wrong-Owner Protection in UI (matches server 403)
  const isWrongOwner =
    isEditMode &&
    selectedEvent?.createdBy?._id &&
    user?._id &&
    selectedEvent.createdBy._id !== user._id;

  if (isWrongOwner) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <span className="inline-block rounded-full bg-rose-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-700">
            403 Forbidden
          </span>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Not Event Owner</h1>
          <p className="mt-2 text-sm text-slate-600">
            You can only edit events that your account created.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-block rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const parsedFeePreview = Number(formData.fee);
  const feePreviewLabel =
    !Number.isNaN(parsedFeePreview) && parsedFeePreview >= 0 ? formatFee(parsedFeePreview) : "Invalid";

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/dashboard"
        className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        <FaArrowLeft className="h-3.5 w-3.5" />
        Back to Dashboard
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {isEditMode ? "Edit Event" : "Create New Tech Event"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEditMode
            ? "Update workshop details. Changes reflect immediately for participants."
            : "Publish a workshop or meetup for developers across India."}
        </p>

        <div className="mt-5">
          <ErrorBanner message={validationError || error} />
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="ev-title" className="block text-sm font-semibold text-slate-700">
              Event Title *
            </label>
            <input
              id="ev-title"
              type="text"
              value={formData.title}
              onChange={(e) => handleChange("title", e.target.value)}
              placeholder="e.g. Zero-Downtime Express API Deployment Lab"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ev-host" className="block text-sm font-semibold text-slate-700">
                Host Name *
              </label>
              <input
                id="ev-host"
                type="text"
                value={formData.hostName}
                onChange={(e) => handleChange("hostName", e.target.value)}
                placeholder="e.g. Razorpay DevRel"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="ev-date" className="block text-sm font-semibold text-slate-700">
                Event Date * <span className="font-normal text-xs text-slate-500">(Future date)</span>
              </label>
              <input
                id="ev-date"
                type="date"
                value={formData.eventDate}
                onChange={(e) => handleChange("eventDate", e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="ev-category" className="block text-sm font-semibold text-slate-700">
                Category *
              </label>
              <select
                id="ev-category"
                value={formData.category}
                onChange={(e) => handleChange("category", e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ev-mode" className="block text-sm font-semibold text-slate-700">
                Mode *
              </label>
              <select
                id="ev-mode"
                value={formData.mode}
                onChange={(e) => handleChange("mode", e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                {MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ev-fee" className="block text-sm font-semibold text-slate-700">
                Fee (INR) *{" "}
                <span className="ml-1 rounded bg-teal-50 px-1.5 py-0.5 text-xs font-bold text-teal-700">
                  {feePreviewLabel}
                </span>
              </label>
              <input
                id="ev-fee"
                type="number"
                value={formData.fee}
                onChange={(e) => handleChange("fee", e.target.value)}
                placeholder="0 for Free"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-location" className="block text-sm font-semibold text-slate-700">
              Location / Stream Link *
            </label>
            <input
              id="ev-location"
              type="text"
              value={formData.location}
              onChange={(e) => handleChange("location", e.target.value)}
              placeholder="e.g. Bengaluru, Koramangala + Zoom Stream"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label htmlFor="ev-tags" className="block text-sm font-semibold text-slate-700">
              Tags <span className="font-normal text-xs text-slate-500">(Comma-separated)</span>
            </label>
            <input
              id="ev-tags"
              type="text"
              value={formData.tagsInput}
              onChange={(e) => handleChange("tagsInput", e.target.value)}
              placeholder="React, TypeScript, Tailwind CSS"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label htmlFor="ev-desc" className="block text-sm font-semibold text-slate-700">
              Description *
            </label>
            <textarea
              id="ev-desc"
              rows={4}
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              placeholder="Describe what participants will build, prerequisites, and agenda..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <Link
              to="/dashboard"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-teal-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? isEditMode
                  ? "Saving Changes..."
                  : "Publishing..."
                : isEditMode
                  ? "Save Changes"
                  : "Publish Event"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
