import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaBars, FaTimes, FaCalendarAlt, FaPlus, FaSignOutAlt } from "react-icons/fa";
import { logoutUser } from "../store/slices/authSlice";
import { clearRegistrationsState } from "../store/slices/registrationsSlice";

/**
 * Top Navigation Bar with Strict RBAC Link Visibility
 *
 * Role Visibility Rules:
 * - Guest & Participant: see "Home" and "Find Events"
 * - Organizer: "Find Events" is STRICTLY HIDDEN; sees "Dashboard" and "+ Create Event"
 * - Mobile (< 768px): clean hamburger drawer so 375px viewports have zero horizontal overflow.
 */
export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const isOrganizer = user?.role === "organizer";

  function handleLogout() {
    dispatch(logoutUser());
    dispatch(clearRegistrationsState());
    setMobileOpen(false);
    navigate("/login");
  }

  const navLinkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? "bg-teal-50 text-teal-700"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-600 text-white">
            <FaCalendarAlt className="h-4 w-4" />
          </span>
          <span>EventHub</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-2 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>

          {/* Strict Role Visibility: Hide Find Events for Organizer accounts */}
          {!isOrganizer && (
            <NavLink to="/events" className={navLinkClass}>
              Find Events
            </NavLink>
          )}

          {user && (
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
          )}

          {isOrganizer && (
            <NavLink
              to="/create-event"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700"
            >
              <FaPlus className="h-3.5 w-3.5" />
              Create Event
            </NavLink>
          )}
        </nav>

        {/* Desktop Auth Controls */}
        <div className="hidden items-center gap-3 md:flex">
          {!user ? (
            <>
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-700"
              >
                Register
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900 leading-tight">{user.name}</p>
                <span className="inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-teal-700 border border-teal-200">
                  {user.role}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
              >
                <FaSignOutAlt className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 md:hidden"
        >
          {mobileOpen ? <FaTimes className="h-5 w-5" /> : <FaBars className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer Menu (< 768px) */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col space-y-2">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Home
            </NavLink>

            {!isOrganizer && (
              <NavLink to="/events" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Find Events
              </NavLink>
            )}

            {user && (
              <NavLink
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                Dashboard
              </NavLink>
            )}

            {isOrganizer && (
              <NavLink
                to="/create-event"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-medium text-white hover:bg-teal-700"
              >
                <FaPlus className="h-3.5 w-3.5" />
                Create Event
              </NavLink>
            )}

            <div className="border-t border-slate-200 pt-3">
              {!user ? (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-teal-600 px-3 py-2 text-center text-sm font-medium text-white hover:bg-teal-700"
                  >
                    Register
                  </Link>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="text-xs capitalize text-teal-700">{user.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <FaSignOutAlt className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
