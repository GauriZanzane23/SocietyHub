import { useState } from "react";
import "./Login.css";

const API_BASE = "http://localhost:8080/societyhub/api/auth";

export default function Login({ onLogin }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [flatNo, setFlatNo] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("admin"); // "admin" | "resident" | "gate"
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [allowOfflineDemo, setAllowOfflineDemo] = useState(false);
  const [showDemoAction, setShowDemoAction] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);

  const normalizeRole = (rawRole) => {
    const r = (rawRole || "admin").toLowerCase();
    if (r.includes("res")) return "resident";
    if (r.includes("gate") || r.includes("sec")) return "gate";
    return "admin";
  };

  const startDemoSession = (cleanEmail) => {
    onLogin(
      {
        name: name.trim() || cleanEmail.split("@")[0] || "Demo User",
        email: cleanEmail,
        flatNo: flatNo.trim(),
        role,
        demo: true,
      },
      { persist: rememberMe }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", message: "" });
    setShowDemoAction(false);
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const endpoint = mode === "login" ? `${API_BASE}/login` : `${API_BASE}/register`;
    const payload =
      mode === "login"
        ? { email: cleanEmail, password, role }
        : {
            name: name.trim(),
            flatNo: flatNo.trim(),
            email: cleanEmail,
            password,
            role,
          };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const contentType = res.headers.get("content-type") || "";
      const rawText = await res.text();
      let data = {};
      if (contentType.includes("application/json") && rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = {};
        }
      }

      if (!res.ok) {
        setStatus({
          type: "error",
          message:
            data.message ||
            data.error ||
            (res.status === 401
              ? "Invalid email or password."
              : `Authentication failed (HTTP ${res.status}).`),
        });
        return;
      }

      if (mode === "register") {
        setMode("login");
        setPassword("");
        setStatus({
          type: "success",
          message: data.message || "Account created. Please sign in.",
        });
        return;
      }

      onLogin(
        {
          name: data.name || name.trim() || cleanEmail.split("@")[0],
          email: data.email || cleanEmail,
          flatNo: data.flatNo || data.flat_no || flatNo.trim() || "",
          role: normalizeRole(data.role || role),
          token: data.token || null,
        },
        { persist: rememberMe }
      );
    } catch {
      if (allowOfflineDemo && mode === "login" && cleanEmail && password) {
        startDemoSession(cleanEmail);
        return;
      }

      setShowDemoAction(mode === "login" && Boolean(cleanEmail && password));
      setStatus({
        type: "error",
        message:
          "Cannot reach Tomcat auth API (localhost:8080/societyhub/api/auth).",
      });
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (presetRole, presetEmail) => {
    setMode("login");
    setRole(presetRole);
    setEmail(presetEmail);
    setPassword("Society@123");
    setStatus({ type: "", message: "" });
    setShowDemoAction(false);
  };

  return (
    <div className="auth-shell">
      <section className="auth-brand-panel">
        <div className="auth-brand-top">
          <div className="auth-mark">SH</div>
          <div>
            <div className="auth-brand-name">SocietyHub</div>
            <div className="auth-brand-tag">Smart Residential ERP</div>
          </div>
        </div>

        <div className="auth-hero">
          <h1>One platform for committees, residents, and gate security.</h1>
          <p>
            Manage notices, flat directories, maintenance ledgers, complaints,
            visitor passes, and utility meters from role-scoped workspaces.
          </p>
        </div>

        <div className="auth-metrics">
          <div className="auth-metric">
            <strong>/admin</strong>
            <span>Command Center &amp; CRUD</span>
          </div>
          <div className="auth-metric">
            <strong>/resident</strong>
            <span>Dues, Notices &amp; Tickets</span>
          </div>
          <div className="auth-metric">
            <strong>/gate</strong>
            <span>Check-ins &amp; Vehicle Logs</span>
          </div>
        </div>

        <div className="auth-footer-note">
          Jakarta EE · Apache Tomcat 10.1 · MySQL
        </div>
      </section>

      <section className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              className={mode === "login" ? "is-active" : ""}
              onClick={() => {
                setMode("login");
                setStatus({ type: "", message: "" });
                setShowDemoAction(false);
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "register"}
              className={mode === "register" ? "is-active" : ""}
              onClick={() => {
                setMode("register");
                setStatus({ type: "", message: "" });
                setShowDemoAction(false);
              }}
            >
              Create Account
            </button>
          </div>

          <div className="auth-heading">
            <h2>{mode === "login" ? "Welcome back" : "Register member"}</h2>
            <p>
              {mode === "login"
                ? "Sign in with your society credentials."
                : "Request access linked to your flat or desk."}
            </p>
          </div>

          {status.message && (
            <div className={`auth-alert auth-alert--${status.type}`}>
              <div>{status.message}</div>
              {showDemoAction && (
                <button
                  type="button"
                  className="auth-demo-btn"
                  onClick={() => startDemoSession(email.trim().toLowerCase())}
                >
                  Continue in Offline Demo ({role})
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === "register" && (
              <div className="auth-row-2">
                <label className="auth-field">
                  <span>Full Name</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Gauri Zanzane"
                  />
                </label>

                <label className="auth-field">
                  <span>Flat / Wing</span>
                  <input
                    type="text"
                    value={flatNo}
                    onChange={(e) => setFlatNo(e.target.value)}
                    placeholder="A-402"
                  />
                </label>
              </div>
            )}

            <label className="auth-field">
              <span>Email Address</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@societyhub.in"
              />
            </label>

            <label className="auth-field">
              <span>Password</span>
              <div className="auth-password">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </label>

            <label className="auth-field">
              <span>Portal Role</span>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="admin">Admin Command Center</option>
                <option value="resident">Resident Portal</option>
                <option value="gate">Gate / Security Desk</option>
              </select>
            </label>

            <div className="auth-options">
              <label className="auth-check">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Keep me signed in</span>
              </label>

              <label className="auth-check">
                <input
                  type="checkbox"
                  checked={allowOfflineDemo}
                  onChange={(e) => setAllowOfflineDemo(e.target.checked)}
                />
                <span>Offline demo fallback</span>
              </label>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              {loading
                ? mode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : mode === "login"
                ? "Sign In to Portal"
                : "Create Account"}
            </button>
          </form>

          {mode === "login" && (
            <div className="auth-presets">
              <span>Prefill test accounts</span>
              <div>
                <button
                  type="button"
                  onClick={() => applyPreset("admin", "admin@societyhub.in")}
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPreset("resident", "resident@societyhub.in")
                  }
                >
                  Resident
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("gate", "gate@societyhub.in")}
                >
                  Gate Desk
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}