import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { clearAuthError, loginUser } from "../store/slices/authSlice";
import { isValidEmailClient } from "../utils/formatters";
import { ErrorBanner } from "../components/StatusStates";

/**
 * Login Page (`/login`)
 * Includes role indicator tabs for quick demo/role clarity, strict email validation,
 * password eye-icon toggle, and optional "Remember Me" persistence.
 */
export default function LoginPage() {
  const [selectedRoleTab, setSelectedRoleTab] = useState("participant");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [fieldError, setFieldError] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { user, loading, error } = useSelector((state) => state.auth);
  const redirectTarget = location.state?.from;

  useEffect(() => {
    if (user) {
      if (redirectTarget) {
        navigate(redirectTarget, { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    }
  }, [user, navigate, redirectTarget]);

  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFieldError("");

    if (!isValidEmailClient(email)) {
      setFieldError("Please enter a valid email address with a domain (e.g. name@example.com).");
      return;
    }

    if (!password) {
      setFieldError("Please enter your password.");
      return;
    }

    await dispatch(loginUser({ email: email.trim(), password, rememberMe }));
  }

  function fillDemoAccount(demoEmail, role) {
    setSelectedRoleTab(role);
    setEmail(demoEmail);
    setPassword("Password@123");
    setFieldError("");
    dispatch(clearAuthError());
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">Sign in to EventHub</h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your participant registrations or organizer workspace.
          </p>
        </div>

        {/* Role Selector Tabs (matches Participant vs Organizer mental model) */}
        <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          {["participant", "organizer"].map((roleOption) => (
            <button
              key={roleOption}
              type="button"
              onClick={() => setSelectedRoleTab(roleOption)}
              className={`rounded-lg py-2 text-xs font-bold uppercase tracking-wide transition-colors ${
                selectedRoleTab === roleOption
                  ? "bg-white text-teal-700 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {roleOption}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <ErrorBanner message={fieldError || error} />
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold text-slate-700">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                selectedRoleTab === "organizer" ? "priya@razorpay.com" : "aarav@eventhub.com"
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-3.5 pr-10 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <FaEyeSlash className="h-4 w-4" /> : <FaEye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Optional Remember Me checkbox */}
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600"
            />
            <span>Remember me on this device</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Quick Demo Seed Accounts */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Seeded Demo Accounts
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fillDemoAccount("aarav@eventhub.com", "participant")}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-500 hover:text-teal-700"
            >
              Participant (Aarav)
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount("priya@razorpay.com", "organizer")}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-500 hover:text-teal-700"
            >
              Organizer 1 (Priya)
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount("rohan@vercelindia.com", "organizer")}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-teal-500 hover:text-teal-700"
            >
              Organizer 2 (Rohan)
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          New to EventHub?{" "}
          <Link to="/register" className="font-semibold text-teal-700 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
