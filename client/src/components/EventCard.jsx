import { Link } from "react-router-dom";
import { FaCalendarDay, FaMapMarkerAlt, FaBookmark, FaRegBookmark, FaArrowRight } from "react-icons/fa";
import { formatEventDate, formatFee, getModeBadgeClass } from "../utils/formatters";

/**
 * Uniform-height Event Card (`h-full flex flex-col`)
 * Displays category, mode, fee ("Free" when 0), host name, date/location, tags,
 * and role-safe bookmark toggle (hidden for Organizer accounts).
 */
export default function EventCard({
  event,
  showBookmarkButton = false,
  isBookmarked = false,
  onToggleBookmark,
  bookmarkLoading = false,
}) {
  const isFree = Number(event.fee) === 0;

  return (
    <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      {/* Top Meta Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {event.category}
          </span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getModeBadgeClass(event.mode)}`}>
            {event.mode}
          </span>
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
            isFree
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-slate-900 text-white"
          }`}
        >
          {formatFee(event.fee)}
        </span>
      </div>

      {/* Title & Host */}
      <div className="mt-3">
        <Link
          to={`/events/${event._id}`}
          className="text-lg font-bold leading-snug text-slate-900 transition-colors hover:text-teal-700"
        >
          {event.title}
        </Link>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-teal-700">
          Hosted by {event.hostName}
        </p>
      </div>

      {/* Short Description */}
      <p className="mt-2.5 line-clamp-2 text-sm text-slate-600">{event.description}</p>

      {/* Date & Location */}
      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <FaCalendarDay className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>{formatEventDate(event.eventDate)}</span>
        </div>
        <div className="flex items-center gap-2">
          <FaMapMarkerAlt className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{event.location}</span>
        </div>
      </div>

      {/* Tag Pills */}
      {event.tags?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {event.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Card Footer pinned to bottom (`mt-auto`) */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <Link
          to={`/events/${event._id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800"
        >
          View Details
          <FaArrowRight className="h-3 w-3" />
        </Link>

        {showBookmarkButton && (
          <button
            type="button"
            disabled={bookmarkLoading}
            onClick={() => onToggleBookmark?.(event._id)}
            aria-label={isBookmarked ? "Remove bookmark" : "Bookmark event"}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              isBookmarked
                ? "border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {isBookmarked ? (
              <>
                <FaBookmark className="h-3 w-3" />
                Saved
              </>
            ) : (
              <>
                <FaRegBookmark className="h-3 w-3" />
                Save
              </>
            )}
          </button>
        )}
      </div>
    </article>
  );
}
