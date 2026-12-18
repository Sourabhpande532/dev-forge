import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  FaBookmark,
  FaCalendarAlt,
  FaCheck,
  FaEdit,
  FaPlus,
  FaTimes,
  FaTrashAlt,
  FaUsers,
  FaArchive,
  FaUndo,
} from "react-icons/fa";
import { fetchMyBookmarks, toggleEventBookmark } from "../store/slices/authSlice";
import { fetchMyEvents, updateExistingEvent } from "../store/slices/eventsSlice";
import {
  fetchEventAttendees,
  fetchMyRegistrations,
  updateAttendeeStatus,
  withdrawRegistration,
} from "../store/slices/registrationsSlice";
import { formatEventDate, formatFee, getStatusBadgeClass } from "../utils/formatters";
import {
  EmptyState,
  ErrorBanner,
  LoadingSpinner,
  SuccessBanner,
} from "../components/StatusStates";

/**
 * Role-Based Dashboard (`/dashboard`)
 *
 * - Participant View:
 *   - Tab 1: My Registrations (shows status + live Withdraw button)
 *   - Tab 2: My Bookmarks (instant Remove Bookmark without page reload)
 * - Organizer View:
 *   - Summary Metrics (`Active Events`, `Total Registrations`)
 *   - My Events List (`Edit`, `Archive`/`Reactivate`, `View Attendees`)
 *   - Live Attendees Panel (`Accept` / `Reject` updates status without reload)
 */
export default function DashboardPage() {
  const { user } = useSelector((state) => state.auth);

  if (!user) return null;

  return user.role === "organizer" ? <OrganizerDashboard user={user} /> : <ParticipantDashboard />;
}

function ParticipantDashboard() {
  const [activeTab, setActiveTab] = useState("registrations");
  const [toast, setToast] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { bookmarkedEvents, bookmarkLoading } = useSelector((state) => state.auth);
  const { myRegistrations, loading, actionLoading, error } = useSelector(
    (state) => state.registrations
  );

  useEffect(() => {
    dispatch(fetchMyRegistrations());
    dispatch(fetchMyBookmarks());
  }, [dispatch]);

  async function handleWithdraw(eventId) {
    setToast("");
    const result = await dispatch(withdrawRegistration(eventId));
    if (withdrawRegistration.fulfilled.match(result)) {
      setToast("Registration withdrawn cleanly.");
    }
  }

  async function handleRemoveBookmark(eventId) {
    setToast("");
    const result = await dispatch(toggleEventBookmark(eventId));
    if (toggleEventBookmark.fulfilled.match(result)) {
      setToast("Removed event from your bookmarks.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Participant Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your event registrations and saved workshops.
          </p>
        </div>
        <Link
          to="/events"
          className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          Browse More Events
        </Link>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("registrations")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === "registrations"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          <FaCalendarAlt className="h-4 w-4" />
          My Registrations ({myRegistrations.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("bookmarks")}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
            activeTab === "bookmarks"
              ? "border-teal-600 text-teal-700"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          <FaBookmark className="h-4 w-4" />
          My Bookmarks ({bookmarkedEvents.length})
        </button>
      </div>

      <div className="mb-4 space-y-3">
        <SuccessBanner message={toast} onDismiss={() => setToast("")} />
        <ErrorBanner message={error} onRetry={() => dispatch(fetchMyRegistrations())} />
      </div>

      {/* Tab 1: My Registrations */}
      {activeTab === "registrations" && (
        <>
          {loading ? (
            <LoadingSpinner label="Loading your registrations..." />
          ) : myRegistrations.length === 0 ? (
            <EmptyState
              title="No event registrations yet"
              description="Explore upcoming frontend, backend, AI, and DevOps workshops to register."
              actionLabel="Find Events"
              onAction={() => navigate("/events")}
            />
          ) : (
            <div className="space-y-4">
              {myRegistrations.map((reg) => {
                const ev = reg.event;
                if (!ev) return null;
                return (
                  <div
                    key={reg._id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${getStatusBadgeClass(
                            reg.status
                          )}`}
                        >
                          {reg.status}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          {ev.category} · {ev.mode} · {formatFee(ev.fee)}
                        </span>
                      </div>

                      <Link
                        to={`/events/${ev._id}`}
                        className="mt-2 block text-lg font-bold text-slate-900 hover:text-teal-700"
                      >
                        {ev.title}
                      </Link>
                      <p className="mt-1 text-xs text-slate-600">
                        Hosted by <span className="font-semibold">{ev.hostName}</span> ·{" "}
                        {formatEventDate(ev.eventDate)} · {ev.location}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        to={`/events/${ev._id}`}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Details
                      </Link>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleWithdraw(ev._id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <FaTrashAlt className="h-3 w-3" />
                        Withdraw
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Tab 2: My Bookmarks */}
      {activeTab === "bookmarks" && (
        <>
          {bookmarkLoading && bookmarkedEvents.length === 0 ? (
            <LoadingSpinner label="Loading saved events..." />
          ) : bookmarkedEvents.length === 0 ? (
            <EmptyState
              title="No bookmarked events"
              description="Save interesting events from Event Discovery or Event Details to revisit them quickly."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {bookmarkedEvents.map((ev) => (
                <div
                  key={ev._id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {ev.category} · {ev.mode}
                      </span>
                      <span className="text-xs font-bold text-teal-700">{formatFee(ev.fee)}</span>
                    </div>
                    <Link
                      to={`/events/${ev._id}`}
                      className="mt-2.5 block text-base font-bold text-slate-900 hover:text-teal-700"
                    >
                      {ev.title}
                    </Link>
                    <p className="mt-1 text-xs text-slate-600">
                      {ev.hostName} · {formatEventDate(ev.eventDate)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <Link
                      to={`/events/${ev._id}`}
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Open Event →
                    </Link>
                    <button
                      type="button"
                      disabled={bookmarkLoading}
                      onClick={() => handleRemoveBookmark(ev._id)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function OrganizerDashboard({ user }) {
  const [toast, setToast] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { myEvents, summary, myEventsLoading, submitting, error } = useSelector(
    (state) => state.events
  );
  const {
    activeEventId,
    activeEventTitle,
    activeAttendees,
    attendeesLoading,
    updatingRegId,
    error: regError,
  } = useSelector((state) => state.registrations);

  useEffect(() => {
    dispatch(fetchMyEvents());
  }, [dispatch]);

  async function handleToggleArchive(ev) {
    setToast("");
    const nextStatus = ev.status === "active" ? "archived" : "active";
    const result = await dispatch(
      updateExistingEvent({ eventId: ev._id, updates: { status: nextStatus } })
    );
    if (updateExistingEvent.fulfilled.match(result)) {
      setToast(
        nextStatus === "archived"
          ? `Archived "${ev.title}".`
          : `Reactivated "${ev.title}".`
      );
    }
  }

  function handleViewAttendees(eventId) {
    dispatch(fetchEventAttendees(eventId));
  }

  async function handleAttendeeDecision(regId, status) {
    setToast("");
    const result = await dispatch(updateAttendeeStatus({ regId, status }));
    if (updateAttendeeStatus.fulfilled.match(result)) {
      setToast(`Attendee marked as ${status}.`);
      // Refresh summary counts cleanly in background
      dispatch(fetchMyEvents());
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Organizer Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <span className="font-semibold text-slate-900">{user.name}</span>
            {user.organization ? ` (${user.organization})` : ""}
          </p>
        </div>

        <Link
          to="/create-event"
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <FaPlus className="h-3.5 w-3.5" />
          Create Event
        </Link>
      </div>

      {/* Summary Metric Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Active Events
          </p>
          <p className="mt-2 text-3xl font-extrabold text-teal-700">{summary.activeEvents}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Registrations
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {summary.totalRegistrations}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Archived Events
          </p>
          <p className="mt-2 text-3xl font-extrabold text-slate-600">{summary.archivedEvents}</p>
        </div>
      </div>

      <div className="mb-4 space-y-3">
        <SuccessBanner message={toast} onDismiss={() => setToast("")} />
        <ErrorBanner message={error || regError} onRetry={() => dispatch(fetchMyEvents())} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Organizer's Events List */}
        <div className="lg:col-span-7">
          <h2 className="mb-3 text-lg font-bold text-slate-900">My Published Events</h2>

          {myEventsLoading ? (
            <LoadingSpinner label="Loading your events..." />
          ) : myEvents.length === 0 ? (
            <EmptyState
              title="You haven't published any events yet"
              description="Create your first technical workshop or meetup to start collecting registrations."
              actionLabel="Create Your First Event"
              onAction={() => navigate("/create-event")}
            />
          ) : (
            <div className="space-y-4">
              {myEvents.map((ev) => {
                const isSelected = activeEventId === ev._id;
                return (
                  <div
                    key={ev._id}
                    className={`rounded-xl border bg-white p-5 shadow-sm transition-colors ${
                      isSelected ? "border-teal-500 ring-1 ring-teal-500/30" : "border-slate-200"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${getStatusBadgeClass(
                            ev.status
                          )}`}
                        >
                          {ev.status}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          {ev.category} · {ev.mode} · {formatFee(ev.fee)}
                        </span>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                        {ev.registrationCount || 0} attendees
                      </span>
                    </div>

                    <Link
                      to={`/events/${ev._id}`}
                      className="mt-2 block text-base font-bold text-slate-900 hover:text-teal-700"
                    >
                      {ev.title}
                    </Link>
                    <p className="mt-1 text-xs text-slate-600">
                      {formatEventDate(ev.eventDate)} · {ev.location}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <Link
                        to={`/edit-event/${ev._id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <FaEdit className="h-3 w-3" />
                        Edit
                      </Link>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleToggleArchive(ev)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {ev.status === "active" ? (
                          <>
                            <FaArchive className="h-3 w-3" />
                            Archive
                          </>
                        ) : (
                          <>
                            <FaUndo className="h-3 w-3" />
                            Reactivate
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleViewAttendees(ev._id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isSelected
                            ? "bg-teal-600 text-white"
                            : "bg-teal-50 text-teal-700 border border-teal-200 hover:bg-teal-100"
                        }`}
                      >
                        <FaUsers className="h-3 w-3" />
                        View Attendees
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Attendees Management Panel */}
        <div className="lg:col-span-5">
          <div className="sticky top-20 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">Event Attendees</h2>

            {!activeEventId ? (
              <p className="mt-3 text-sm text-slate-600">
                Select <span className="font-semibold text-teal-700">View Attendees</span> on any
                of your events to review participants and accept or reject registrations live.
              </p>
            ) : attendeesLoading ? (
              <LoadingSpinner label="Loading attendees..." />
            ) : (
              <div className="mt-3">
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                  {activeEventTitle} ({activeAttendees.length})
                </p>

                {activeAttendees.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No participants have registered for this event yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {activeAttendees.map((att) => (
                      <div
                        key={att._id}
                        className="rounded-lg border border-slate-200 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {att.participant?.name || "Participant"}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {att.participant?.email}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${getStatusBadgeClass(
                              att.status
                            )}`}
                          >
                            {att.status}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            disabled={updatingRegId === att._id || att.status === "accepted"}
                            onClick={() => handleAttendeeDecision(att._id, "accepted")}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <FaCheck className="h-3 w-3" />
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={updatingRegId === att._id || att.status === "rejected"}
                            onClick={() => handleAttendeeDecision(att._id, "rejected")}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <FaTimes className="h-3 w-3" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
