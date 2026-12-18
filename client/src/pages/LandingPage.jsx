import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaSearch, FaArrowRight, FaLaptopCode, FaServer, FaRobot, FaCloud } from "react-icons/fa";
import { fetchFeaturedEvents } from "../store/slices/eventsSlice";
import { toggleEventBookmark } from "../store/slices/authSlice";
import EventCard from "../components/EventCard";
import { ErrorBanner, EventGridSkeleton, EmptyState } from "../components/StatusStates";

const CATEGORY_CARDS = [
  { name: "Frontend", desc: "React, CSS, Web Performance & A11y", icon: FaLaptopCode },
  { name: "Backend", desc: "Node.js, Databases, APIs & Queues", icon: FaServer },
  { name: "AI", desc: "RAG, Tool Agents & Open Models", icon: FaRobot },
  { name: "DevOps", desc: "Kubernetes, Observability & Edge", icon: FaCloud },
];

/**
 * Landing Page (`/`)
 * Displays clean slate/teal hero with search redirecting to `/events?search=...`,
 * quick category links, and featured tech workshops from varied realistic hosts.
 */
export default function LandingPage() {
  const [heroSearch, setHeroSearch] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { featuredItems, featuredLoading, error } = useSelector((state) => state.events);
  const { user, bookmarkLoading } = useSelector((state) => state.auth);

  const isParticipant = user?.role === "participant";
  const isOrganizer = user?.role === "organizer";
  const bookmarkIds = user?.bookmarks || [];

  useEffect(() => {
    dispatch(fetchFeaturedEvents());
  }, [dispatch]);

  function handleHeroSearchSubmit(e) {
    e.preventDefault();
    const trimmed = heroSearch.trim();
    if (trimmed) {
      navigate(`/events?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/events");
    }
  }

  return (
    <div>
      {/* Clean Slate + Teal Hero Section (No purple-blue gradients) */}
      <section className="border-b border-slate-200 bg-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center rounded-full border border-teal-500/40 bg-teal-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-teal-300">
              Developer Workshops & Meetups Portal
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              Discover practical tech events built by engineering teams.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Explore hands-on sessions across Frontend, Backend, AI, and DevOps hosted by active
              developer communities—online, in-person, and hybrid.
            </p>

            {/* Hero Search Bar redirecting to /events?search=... */}
            <form
              onSubmit={handleHeroSearchSubmit}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <FaSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Search React, RAG, Kubernetes, or host like Razorpay..."
                  aria-label="Search tech events"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-500"
              >
                Search Events
                <FaArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>

            {/* Role-Aware Quick CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-slate-300">
              {!isOrganizer ? (
                <Link
                  to="/events"
                  className="font-semibold text-teal-300 underline-offset-4 hover:text-teal-200 hover:underline"
                >
                  Browse all upcoming events →
                </Link>
              ) : (
                <Link
                  to="/create-event"
                  className="font-semibold text-teal-300 underline-offset-4 hover:text-teal-200 hover:underline"
                >
                  Publish a new workshop →
                </Link>
              )}
              {!user && (
                <Link
                  to="/register"
                  className="text-slate-300 underline-offset-4 hover:text-white hover:underline"
                >
                  Create a free account
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Category Strip */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_CARDS.map(({ name, desc, icon: Icon }) => (
            <Link
              key={name}
              to={`/events?category=${encodeURIComponent(name)}`}
              className="group flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-teal-300 hover:shadow"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900 group-hover:text-teal-700">
                  {name}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured / Recent Events Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Featured & Upcoming Events</h2>
            <p className="mt-1 text-sm text-slate-600">
              Curated sessions from engineering teams and developer communities.
            </p>
          </div>
          {!isOrganizer && (
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View All Events
              <FaArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        <ErrorBanner message={error} onRetry={() => dispatch(fetchFeaturedEvents())} />

        {featuredLoading ? (
          <div className="mt-4">
            <EventGridSkeleton count={6} />
          </div>
        ) : featuredItems.length === 0 ? (
          <EmptyState
            title="No upcoming events available"
            description="Check back soon for new tech workshops and community meetups."
          />
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredItems.slice(0, 6).map((event) => (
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
      </section>
    </div>
  );
}
