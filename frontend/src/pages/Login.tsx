import { FormEvent, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { loginUser } from "../api/authApi";
import { getErrorMessage } from "../api/axios";
import { Alert, Field, Spinner } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useSlow } from "../lib/useSlow";
import { emailError } from "../lib/validation";
import { UserRole } from "../types/user";

const copy = {
  admin: {
    title: "Admin login",
    heading: "Run the team from one place.",
    text: "Upload contact lists, see how tasks are shared, and add or remove agents.",
  },
  agent: {
    title: "Agent login",
    heading: "Your contacts, ready to call.",
    text: "See the tasks assigned to you, with notes and a phone number for each one.",
  },
};

const roles: UserRole[] = ["admin", "agent"];

export default function Login({ role }: { role: UserRole }) {
  const location = useLocation();
  const { token, role: userRole, notice, login, logout, clearNotice } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: "", password: "" });
  const [failure, setFailure] = useState("");
  const [loading, setLoading] = useState(false);
  const slow = useSlow(loading);

  // Covers both "just logged in" and "opened this page while logged in".
  if (token && userRole === role) {
    const from: string | undefined = location.state?.from;
    return (
      <Navigate to={from?.startsWith(`/${role}`) ? from : `/${role}`} replace />
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setFailure("");
    clearNotice();

    const found = {
      email: emailError(email),
      password: password ? "" : "Enter your password",
    };
    setErrors(found);
    if (found.email || found.password) return;

    setLoading(true);
    try {
      const data = await loginUser({
        email: email.trim().toLowerCase(),
        password,
        loginAs: role,
      });
      login(data.token, data.user.role);
    } catch (err) {
      setFailure(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <div className="grid flex-1 md:grid-cols-2">
      <div className="hidden flex-col justify-center bg-petrol py-16 pr-12 pl-[max(1.25rem,calc((100vw-74rem)/2))] text-white md:flex">
        <p className="max-w-md text-4xl leading-tight font-bold text-balance">
          {copy[role].heading}
        </p>
        <p className="mt-4 max-w-md text-lg text-on-petrol">
          {copy[role].text}
        </p>
      </div>

      <div className="flex justify-center px-5 py-12 md:items-center">
        <div className="w-full max-w-sm">
          {/* Role switch */}
          <nav
            aria-label="Choose how to log in"
            className="relative mb-8 grid grid-cols-2 rounded-md bg-mist p-1"
          >
            <span
              aria-hidden="true"
              className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded border border-line bg-white transition-transform duration-200 ease-settle ${
                role === "agent" ? "translate-x-full" : ""
              }`}
            />
            {roles.map((r) => (
              <Link
                key={r}
                to={`/login/${r}`}
                replace
                onClick={() => {
                  setFailure("");
                  setErrors({ email: "", password: "" });
                }}
                aria-current={role === r ? "page" : undefined}
                className={`relative flex min-h-11 items-center justify-center rounded font-semibold ${
                  role === r ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                {r === "admin" ? "Admin" : "Agent"}
              </Link>
            ))}
          </nav>

          <h1 className="mb-6 text-3xl font-bold">{copy[role].title}</h1>

          {token && userRole ? (
            <div className="grid gap-4">
              <p className="text-muted">
                You're logged in as an {userRole}. Log out first to use an{" "}
                {role} account.
              </p>
              <Link to={`/${userRole}`} className="btn btn-primary">
                Back to my dashboard
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="btn btn-secondary"
              >
                Log out and switch
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-5">
              {failure && <Alert tone="error">{failure}</Alert>}
              {!failure && notice === "logged-out" && (
                <Alert tone="success">You're logged out.</Alert>
              )}
              {!failure && notice === "expired" && (
                <Alert tone="info">Your session ended. Log in again.</Alert>
              )}

              <Field
                label="Email"
                type="email"
                name="email"
                autoComplete="username"
                value={email}
                error={errors.email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Field
                label="Password"
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                error={errors.password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <button type="submit" disabled={loading} className="btn btn-primary">
                {loading && <Spinner />}
                {loading ? "Logging in" : "Log in"}
              </button>

              {slow && (
                <p role="status" className="text-sm text-muted">
                  Still connecting. The server can take up to a minute to start.
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
