import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaSearch, FaTimes } from "react-icons/fa";
import { fetchEvents } from "../store/slices/eventsSlice";
import { toggleEventBookmark } from "../store/slices/authSlice";
import EventCard from "../components/EventCard";
import { EmptyState, ErrorBanner, EventGridSkeleton } from "../components/StatusStates";

const CATEGORIES = ["Frontend", "Backend", "AI", "DevOps"];
const MODES = ["Online", "Offline", "Hybrid"];
const FEE_OPTIONS = [
  { label: "Any Fee", value: "" },
  { label: "Free Only (₹0)", value: "0" },
  { label: "Up to ₹300", value: "300" },
  { label: "Up to ₹500", value: "500" },
  { label: "Up to ₹1,000", value: "1000" },
];

/**
 * Events Discovery Page (`/events`)
 *
 * Key Interview Patterns Demonstrated:
 * 1. 350ms Debounced Search: Typing into the search input updates local state immediately
 *    for snappy UI responsiveness, then syncs to URLSearchParams after 350ms of idle time,
 *    ensuring only ONE API request fires after the user stops typing.
 * 2. URLSearchParams Source of Truth: Category, mode, maxFee, sort, and search live in the URL
 *    so pressing F5 reload or sharing a link preserves every active filter!
 */
export default function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useDispatch();

  const urlSearch = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const mode = searchParams.get("mode") || "";
  const maxFee = searchParams.get("maxFee") ?? "";
  const sort = searchParams.get("sort") || "latest";

  // Local controlled input for instant typing feedback before the 350ms debounce commits to URL
  const [searchInput, setSearchInput] = useState(urlSearch);

  const { items, total, loading, error } = useSelector((state) => state.events);
  const { user, bookmarkLoading } = useSelector((state) => state.auth);
  const isParticipant = user?.role === "participant";
  const bookmarkIds = user?.bookmarks || [];

  // Keep local search input aligned when user navigates with browser Back/Forward or Clear Filters
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // 350ms debounce effect: updates `?search=` ONLY when typed input differs from URL param
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmedInput = searchInput.trim();
      if (trimmedInput === urlSearch) {
        return;
      }

      setSearchParams(
        (prev) => {
          const nextParams = new URLSearchParams(prev);
          if (trimmedInput) {
            nextParams.set("search", trimmedInput);
          } else {
            nextParams.delete("search");
          }
          return nextParams;
        },
        { replace: true }
      );
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, setSearchParams]);

  // Fetch events whenever URLSearchParams change (preserves filters on F5 reload!)
  useEffect(() => {
    dispatch(
      fetchEvents({
        search: urlSearch,
        category,
        mode,
        maxFee,
        sort,
      })
    );
  }, [dispatch, urlSearch, category, mode, maxFee, sort]);

  function updateFilterParam(key, value) {
    const nextParams = new URLSearchParams(searchParams);
    if (value !== "" && value !== null && value !== undefined) {
      nextParams.set(key, value);
    } else {
      nextParams.delete(key);
    }
    setSearchParams(nextParams, { replace: true });
  }

  function handleClearFilters() {
    setSearchInput("");
    setSearchParams({}, { replace: true });
  }

  const hasActiveFilters = Boolean(urlSearch || category || mode || maxFee !== "" || sort !== "latest");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Explore Tech Events</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search across event titles, hosts, and tags. Filters stay synced in your URL on refresh.
        </p>
      </div>

      {/* Search & Filter Controls Bar */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          {/* Debounced Search Input */}
          <div className="relative lg:col-span-2">
            <FaSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search title, host, or tag (350ms debounce)..."
              aria-label="Search events by title, host, or tag"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={category}
              onChange={(e) => updateFilterParam("category", e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Mode Filter */}
          <div>
            <select
              value={mode}
              onChange={(e) => updateFilterParam("mode", e.target.value)}
              aria-label="Filter by event mode"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            >
              <option value="">All Modes</option>
              {MODES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* Max Fee Filter */}
          <div>
            <select
              value={maxFee}
              onChange={(e) => updateFilterParam("maxFee", e.target.value)}
              aria-label="Filter by maximum fee"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            >
              {FEE_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Select */}
          <div>
            <select
              value={sort}
              onChange={(e) => updateFilterParam("sort", e.target.value)}
              aria-label="Sort events"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            >
              <option value="latest">Sort: Latest</option>
              <option value="fee-asc">Sort: Fee Low → High</option>
              <option value="fee-desc">Sort: Fee High → Low</option>
            </select>
          </div>
        </div>

        {/* Active Count & Clear Filters */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-medium text-slate-600">
            Showing <span className="font-bold text-slate-900">{loading ? "..." : total}</span>{" "}
            matching {total === 1 ? "event" : "events"}
          </p>

          <button
            type="button"
            disabled={!hasActiveFilters}
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FaTimes className="h-3 w-3" />
            Clear Filters
          </button>
        </div>
      </div>

      {/* Error State */}
      <ErrorBanner
        message={error}
        onRetry={() => dispatch(fetchEvents({ search: urlSearch, category, mode, maxFee, sort }))}
      />

      {/* Loading / Empty / Event Grid */}
      {loading ? (
        <div className="mt-4">
          <EventGridSkeleton count={6} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching events found"
          description="Try clearing some filters or searching for another technology topic or host."
          actionLabel={hasActiveFilters ? "Clear All Filters" : undefined}
          onAction={hasActiveFilters ? handleClearFilters : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((event) => (
            <EventCard
              key={event._id}
              event={event}
              showBookmarkButton={isParticipant}
              isBookmarked={bookmarkIds.includes(event._id)}
              bookmarkLoading={bookmarkLoading}
              onToggleBookmark={(id) => dispatch(toggleEventBookmark(id))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
