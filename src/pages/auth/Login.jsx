import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { getErrorMessage } from "../../api/api";
import { homeFor } from "../../utils/roles";
import { takeFlash } from "../../utils/storage";

export default function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Why the previous session ended (expired, school suspended...), shown once
  const [flash] = useState(takeFlash);

  if (isAuthenticated) return <Navigate to={homeFor(user.role)} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      // Send them back to the page they tried to open, if it suits their role.
      const from = location.state?.from?.pathname;
      const home = homeFor(loggedIn.role);
      navigate(from && from.startsWith(home) ? from : home, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Login failed. Please try again."));
      setSubmitting(false);
    }
  }

  return (
    <div className="login">
      <aside className="login__brand">
        <div className="logo">
          <svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true">
            <circle cx="10" cy="10" r="7" fill="#111" />
            <circle cx="38" cy="10" r="7" fill="#111" />
            <circle cx="24" cy="26" r="19" fill="#fff" />
            <ellipse cx="16" cy="24" rx="5" ry="7" fill="#111" transform="rotate(20 16 24)" />
            <ellipse cx="32" cy="24" rx="5" ry="7" fill="#111" transform="rotate(-20 32 24)" />
            <circle cx="16.5" cy="24" r="1.6" fill="#fff" />
            <circle cx="31.5" cy="24" r="1.6" fill="#fff" />
            <ellipse cx="24" cy="32" rx="3" ry="2" fill="#111" />
          </svg>
          <span>PandaEdu</span>
        </div>
        <h2>School Record Management System</h2>
        <p>Students, attendance and results in one place.</p>
      </aside>

      <main className="login__panel">
        <form className="card login__card" onSubmit={handleSubmit} noValidate>
          <h1>Sign in</h1>

          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="username" value={email}
            onChange={(e) => setEmail(e.target.value)} placeholder="you@school.com" />

          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} placeholder="Your password" />

          {flash && !error && <p className="notice" role="status">{flash}</p>}
          <p className="form-error" role="alert" aria-live="polite">{error}</p>

          <button className="btn btn--primary" type="submit" disabled={submitting}>
            {submitting ? "Signing in..." : "Login"}
          </button>
        </form>
      </main>
    </div>
  );
}
