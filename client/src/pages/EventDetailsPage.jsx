import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  FaArrowLeft,
  FaBookmark,
  FaCalendarDay,
  FaCheckCircle,
  FaEdit,
  FaMapMarkerAlt,
  FaRegBookmark,
  FaUserTie,
  FaUsers,
} from "react-icons/fa";
import { clearSelectedEvent, fetchEventById } from "../store/slices/eventsSlice";
import { toggleEventBookmark } from "../store/slices/authSlice";
import {
  fetchMyRegistrations,
  registerForEvent,
  withdrawRegistration,
} from "../store/slices/registrationsSlice";
import {
  formatEventDate,
  formatFee,
  getModeBadgeClass,
  getStatusBadgeClass,
} from "../utils/formatters";
import { ErrorBanner, LoadingSpinner, SuccessBanner } from "../components/StatusStates";

/**
 * Event Details Page (`/events/:id`)
 *
 * Role Behavior:
 * - Guest: Clicking Register or Bookmark redirects cleanly to `/login`.
 * - Participant: Can Register Now (or Withdraw Registration if already registered) + toggle Bookmark.
 * - Organizer: Register & Bookmark are strictly hidden. Owner sees Edit Event & Manage Attendees links.
 */
export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [feedback, setFeedback] = useState("");

  const { selectedEvent, detailLoading, detailError } = useSelector((state) => state.events);
  const { user, bookmarkLoading } = useSelector((state) => state.auth);
  const { myRegistrations, actionLoading, error: regError } = useSelector(
    (state) => state.registrations
  );

  const isParticipant = user?.role === "participant";
  const isOrganizer = user?.role === "organizer";
  const isOwner =
    isOrganizer &&
    selectedEvent?.createdBy?._id &&
    user?._id &&
    selectedEvent.createdBy._id === user._id;

  const isBookmarked = Boolean(user?.bookmarks?.includes(id));

  // Find whether participant already registered for this event
  const currentRegistration = myRegistrations.find((reg) => {
    const evId = typeof reg.event === "string" ? reg.event : reg.event?._id;
    return evId === id;
  });

  useEffect(() => {
    dispatch(fetchEventById(id));
    return () => {
      dispatch(clearSelectedEvent());
    };
  }, [dispatch, id]);

  useEffect(() => {
    if (isParticipant) {
      dispatch(fetchMyRegistrations());
    }
  }, [dispatch, isParticipant]);

  function handleBack() {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(isOrganizer ? "/dashboard" : "/events");
    }
  }

  async function handleRegisterClick() {
    if (!user) {
      navigate("/login", { state: { from: `/events/${id}` } });
      return;
    }
    setFeedback("");
    const result = await dispatch(registerForEvent(id));
    if (registerForEvent.fulfilled.match(result)) {
      setFeedback("You are registered for this event!");
    }
  }

  async function handleWithdrawClick() {
    setFeedback("");
    const result = await dispatch(withdrawRegistration(id));
    if (withdrawRegistration.fulfilled.match(result)) {
      setFeedback("Your registration has been withdrawn.");
    }
  }

  async function handleBookmarkClick() {
    if (!user) {
      navigate("/login", { state: { from: `/events/${id}` } });
      return;
    }
    setFeedback("");
    const result = await dispatch(toggleEventBookmark(id));
    if (toggleEventBookmark.fulfilled.match(result)) {
      setFeedback(
        result.payload.bookmarked
          ? "Event added to your bookmarks."
          : "Event removed from your bookmarks."
      );
    }
  }

  if (detailLoading) {
    return <LoadingSpinner label="Loading event details..." />;
  }

  if (detailError) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <button
          type="button"
          onClick={handleBack}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <FaArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <ErrorBanner message={detailError} onRetry={() => dispatch(fetchEventById(id))} />
      </div>
    );
  }

  if (!selectedEvent) return null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Back Navigation */}
      <button
        type="button"
        onClick={handleBack}
        className="mb-6 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
      >
        <FaArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      {/* Feedback & Errors */}
      <div className="mb-5 space-y-3">
        <SuccessBanner message={feedback} onDismiss={() => setFeedback("")} />
        <ErrorBanner message={regError} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Event Information */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {selectedEvent.category}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${getModeBadgeClass(
                selectedEvent.mode
              )}`}
            >
              {selectedEvent.mode}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusBadgeClass(
                selectedEvent.status
              )}`}
            >
              {selectedEvent.status}
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {selectedEvent.title}
          </h1>

          <p className="mt-2 text-sm font-semibold text-teal-700">
            Hosted by {selectedEvent.hostName}
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <FaCalendarDay className="mt-0.5 h-4 w-4 text-teal-600" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Event Date</p>
                <p className="text-sm font-medium text-slate-900">
                  {formatEventDate(selectedEvent.eventDate)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FaMapMarkerAlt className="mt-0.5 h-4 w-4 text-teal-600" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Location / Venue</p>
                <p className="text-sm font-medium text-slate-900">{selectedEvent.location}</p>
              </div>
            </div>

            <div className="flex items-start gap-3 sm:col-span-2">
              <FaUserTie className="mt-0.5 h-4 w-4 text-teal-600" />
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">Organizer Contact</p>
                <p className="text-sm font-medium text-slate-900">
                  {selectedEvent.createdBy?.name}
                  {selectedEvent.createdBy?.organization
                    ? ` · ${selectedEvent.createdBy.organization}`
                    : ""}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-base font-bold text-slate-900">About This Workshop</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {selectedEvent.description}
            </p>
          </div>

          {/* Comma-separated tag pills */}
          {selectedEvent.tags?.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Topics</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedEvent.tags.map((tag, index) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
                  >
                    {tag}
                    {index < selectedEvent.tags.length - 1 ? "" : ""}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Tags: {selectedEvent.tags.join(", ")}
              </p>
            </div>
          )}
        </div>

        {/* Action Panel (Role-Aware) */}
        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="border-b border-slate-100 pb-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Entry Fee
            </p>
            <p className="mt-1 text-3xl font-extrabold text-slate-900">
              {formatFee(selectedEvent.fee)}
            </p>
          </div>

          <div className="mt-5 space-y-3">
            {/* Guest Actions -> Redirect to Login */}
            {!user && (
              <>
                <button
                  type="button"
                  onClick={handleRegisterClick}
                  className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
                >
                  Register Now
                </button>
                <button
                  type="button"
                  onClick={handleBookmarkClick}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <FaRegBookmark className="h-4 w-4" />
                  Bookmark Event
                </button>
                <p className="text-center text-xs text-slate-500">
                  Sign in as a Participant to register or save events.
                </p>
              </>
            )}

            {/* Participant Actions */}
            {isParticipant && (
              <>
                {currentRegistration ? (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                      <div className="flex items-center gap-2 font-semibold">
                        <FaCheckCircle className="h-4 w-4 text-emerald-600" />
                        <span>Already Registered</span>
                      </div>
                      <p className="mt-1 text-xs">
                        Status:{" "}
                        <span className="font-bold capitalize">{currentRegistration.status}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleWithdrawClick}
                      className="w-full rounded-lg border border-rose-300 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {actionLoading ? "Processing..." : "Withdraw Registration"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={actionLoading || selectedEvent.status !== "active"}
                    onClick={handleRegisterClick}
                    className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {selectedEvent.status !== "active"
                      ? "Event Archived"
                      : actionLoading
                        ? "Registering..."
                        : "Register Now"}
                  </button>
                )}

                <button
                  type="button"
                  disabled={bookmarkLoading}
                  onClick={handleBookmarkClick}
                  className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    isBookmarked
                      ? "border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {isBookmarked ? (
                    <>
                      <FaBookmark className="h-4 w-4" />
                      Bookmarked
                    </>
                  ) : (
                    <>
                      <FaRegBookmark className="h-4 w-4" />
                      Bookmark Event
                    </>
                  )}
                </button>
              </>
            )}

            {/* Organizer Actions (Register & Bookmark strictly hidden!) */}
            {isOrganizer && (
              <div className="space-y-3">
                {isOwner ? (
                  <>
                    <Link
                      to={`/edit-event/${selectedEvent._id}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
                    >
                      <FaEdit className="h-4 w-4" />
                      Edit Event
                    </Link>
                    <Link
                      to="/dashboard"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <FaUsers className="h-4 w-4" />
                      Manage Attendees
                    </Link>
                  </>
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                    Viewing in read-only Organizer mode. Only the event creator can edit or manage
                    attendees.
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
