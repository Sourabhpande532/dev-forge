import { Link, Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { LoadingSpinner } from "./StatusStates";

/**
 * Route Guard enforcing Authentication and optional RBAC Roles.
 * Waits for `initialized` so F5 page refreshes do not redirect prematurely
 * while `/api/auth/me` is restoring the session.
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const location = useLocation();
  const { user, initialized } = useSelector((state) => state.auth);

  if (!initialized) {
    return <LoadingSpinner label="Checking your session..." />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-xl border border-rose-200 bg-white p-8 text-center shadow-sm">
          <span className="inline-block rounded-full bg-rose-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-700">
            403 Forbidden
          </span>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your <span className="font-semibold capitalize">{user.role}</span> account does not
            have permission to open this page.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/dashboard"
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
