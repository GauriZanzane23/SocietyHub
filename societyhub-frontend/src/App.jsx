import { useState } from "react";
import {
  BrowserRouter,
  Navigate,
  NavLink,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import AdminLayout from "./layouts/AdminLayout";
import Dashboard from "./Dashboard";
import Notices from "./Notices";
import Residents from "./Residents";
import Maintenance from "./Maintenance";
import Complaints from "./Complaints";
import Parking from "./Parking";
import SocietyEvents from "./SocietyEvents";
import Staff from "./Staff";
import Visitors from "./Visitors";
import Utility from "./Utility";
import Login from "./Login";

const STORAGE_KEY = "societyhub_user";

function homeForRole(role) {
  if (role === "resident") return "/resident";
  if (role === "gate") return "/gate";
  return "/admin";
}

function ProtectedRoute({ user, allowedRoles, children }) {
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }
  return children;
}

function PortalShell({ title, subtitle, roleLabel, user, onLogout, navItems, children }) {
  const navigate = useNavigate();
  const displayName = user?.name || user?.email || roleLabel;

  return (
    <div className="cdac-shell">
      <aside className="cdac-sidebar">
        <div className="cdac-brand">
          <div className="cdac-brand__mark">SH</div>
          <div>
            <div className="cdac-brand__name">SocietyHub</div>
            <div className="cdac-brand__sub">{roleLabel}</div>
          </div>
        </div>

        <nav className="cdac-nav">
          <div className="cdac-nav__group">
            <div className="cdac-nav__title">Workspace</div>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `cdac-nav__item ${isActive ? "is-active" : ""}`
                }
              >
                <span>{item.label}</span>
              </NavLink>
            ))}
          </div>

          {user?.role === "admin" && (
            <div className="cdac-nav__group">
              <div className="cdac-nav__title">Switch Interface</div>
              <button
                type="button"
                className="cdac-nav__item"
                onClick={() => navigate("/admin")}
              >
                <span>Admin Command Center</span>
              </button>
              <button
                type="button"
                className="cdac-nav__item"
                onClick={() => navigate("/resident")}
              >
                <span>Resident Portal</span>
              </button>
              <button
                type="button"
                className="cdac-nav__item"
                onClick={() => navigate("/gate")}
              >
                <span>Gate / Security Desk</span>
              </button>
            </div>
          )}
        </nav>

        <div className="cdac-sidebar__footer">
          <div className="cdac-profile">
            <div className="cdac-avatar">
              {displayName.slice(0, 2).toUpperCase()}
            </div>
            <div className="cdac-profile__meta">
              <div className="cdac-profile__name">{displayName}</div>
              <div className="cdac-profile__role">
                {user?.flatNo ? `Flat ${user.flatNo}` : roleLabel}
              </div>
            </div>
          </div>
          {onLogout && (
            <button type="button" className="cdac-logout" onClick={onLogout}>
              Sign out
            </button>
          )}
        </div>
      </aside>

      <div className="cdac-content">
        <header className="cdac-topbar">
          <div>
            <div className="cdac-eyebrow">{subtitle}</div>
            <h1>{title}</h1>
          </div>
          {user?.role === "admin" && (
            <div className="cdac-topbar__actions">
              <button
                type="button"
                className="cdac-btn cdac-btn--ghost"
                onClick={() => navigate("/admin")}
              >
                Command Center
              </button>
            </div>
          )}
        </header>
        <main className="cdac-main">{children}</main>
      </div>
    </div>
  );
}

function ResidentPortal({ user, onLogout }) {
  const navigate = useNavigate();
  const navItems = [
    { to: "/resident", label: "Overview", end: true },
    { to: "/resident/notices", label: "Notices" },
    { to: "/resident/maintenance", label: "My Dues" },
    { to: "/resident/complaints", label: "Complaints" },
    { to: "/resident/events", label: "Events" },
  ];

  return (
    <Routes>
      <Route
        index
        element={
          <PortalShell
            title="Resident Portal"
            subtitle="Flat & Community Services"
            roleLabel="Resident"
            user={user}
            onLogout={onLogout}
            navItems={navItems}
          >
            <section className="cdac-kpis">
              <article className="kpi-card kpi-card--blue">
                <div className="kpi-card__head">
                  <span>Notice Board</span>
                  <span className="kpi-card__tag">Live</span>
                </div>
                <button
                  type="button"
                  className="kpi-card__action"
                  onClick={() => navigate("/resident/notices")}
                >
                  View circulars →
                </button>
              </article>
              <article className="kpi-card kpi-card--amber">
                <div className="kpi-card__head">
                  <span>Maintenance</span>
                  <span className="kpi-card__tag">Billing</span>
                </div>
                <button
                  type="button"
                  className="kpi-card__action"
                  onClick={() => navigate("/resident/maintenance")}
                >
                  Check dues →
                </button>
              </article>
              <article className="kpi-card kpi-card--rose">
                <div className="kpi-card__head">
                  <span>Helpdesk</span>
                  <span className="kpi-card__tag">Tickets</span>
                </div>
                <button
                  type="button"
                  className="kpi-card__action"
                  onClick={() => navigate("/resident/complaints")}
                >
                  Raise complaint →
                </button>
              </article>
            </section>
          </PortalShell>
        }
      />
      <Route
        path="notices"
        element={
          <PortalShell
            title="Society Notices"
            subtitle="Resident Portal"
            roleLabel="Resident"
            user={user}
            onLogout={onLogout}
            navItems={navItems}
          >
            <Notices onBack={() => navigate("/resident")} />
          </PortalShell>
        }
      />
      <Route
        path="maintenance"
        element={
          <PortalShell
            title="Maintenance & Dues"
            subtitle="Resident Portal"
            roleLabel="Resident"
            user={user}
            onLogout={onLogout}
            navItems={navItems}
          >
            <Maintenance onBack={() => navigate("/resident")} />
          </PortalShell>
        }
      />
      <Route
        path="complaints"
        element={
          <PortalShell
            title="Complaints"
            subtitle="Resident Portal"
            roleLabel="Resident"
            user={user}
            onLogout={onLogout}
            navItems={navItems}
          >
            <Complaints onBack={() => navigate("/resident")} />
          </PortalShell>
        }
      />
      <Route
        path="events"
        element={
          <PortalShell
            title="Society Events"
            subtitle="Resident Portal"
            roleLabel="Resident"
            user={user}
            onLogout={onLogout}
            navItems={navItems}
          >
            <SocietyEvents onBack={() => navigate("/resident")} />
          </PortalShell>
        }
      />
      <Route path="*" element={<Navigate to="/resident" replace />} />
    </Routes>
  );
}

function GatePortal({ user, onLogout }) {
  const navigate = useNavigate();
  const navItems = [
    { to: "/gate", label: "Visitor Check-ins", end: true },
    { to: "/gate/parking", label: "Parking Slots" },
    { to: "/gate/staff", label: "Staff & Vendors" },
  ];

  return (
    <Routes>
      <Route
        index
        element={
          <PortalShell
            title="Gate & Security Desk"
            subtitle="Main Entrance Operations"
            roleLabel="Gate Security"
            user={user}
            onLogout={onLogout}
            navItems={navItems}
          >
            <Visitors onBack={() => navigate("/gate")} />
          </PortalShell>
        }
      />
      <Route
        path="parking"
        element={
          <PortalShell
            title="Parking Allocation"
            subtitle="Gate & Security Desk"
            roleLabel="Gate Security"
            user={user}
            onLogout={onLogout}
            navItems={navItems}
          >
            <Parking onBack={() => navigate("/gate")} />
          </PortalShell>
        }
      />
      <Route
        path="staff"
        element={
          <PortalShell
            title="Staff & Vendors"
            subtitle="Gate & Security Desk"
            roleLabel="Gate Security"
            user={user}
            onLogout={onLogout}
            navItems={navItems}
          >
            <Staff onBack={() => navigate("/gate")} />
          </PortalShell>
        }
      />
      <Route path="*" element={<Navigate to="/gate" replace />} />
    </Routes>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const handleLogin = (loggedInUser, options = { persist: true }) => {
    setUser(loggedInUser);
    if (options.persist) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(loggedInUser));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to={homeForRole(user.role)} replace />
            ) : (
              <Login onLogin={handleLogin} />
            )
          }
        />

        <Route
          path="/"
          element={
            <Navigate to={user ? homeForRole(user.role) : "/login"} replace />
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute user={user} allowedRoles={["admin"]}>
              <AdminLayout user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={
              <Dashboard embedded user={user} onLogout={handleLogout} />
            }
          />
          <Route path="notices" element={<Notices />} />
          <Route path="residents" element={<Residents />} />
          <Route path="maintenance" element={<Maintenance />} />
          <Route path="complaints" element={<Complaints />} />
          <Route path="parking" element={<Parking />} />
          <Route path="events" element={<SocietyEvents />} />
          <Route path="staff" element={<Staff />} />
          <Route path="visitors" element={<Visitors />} />
          <Route path="utility" element={<Utility />} />
        </Route>

        <Route
          path="/resident/*"
          element={
            <ProtectedRoute user={user} allowedRoles={["resident", "admin"]}>
              <ResidentPortal user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/gate/*"
          element={
            <ProtectedRoute user={user} allowedRoles={["gate", "admin"]}>
              <GatePortal user={user} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={
            <Navigate to={user ? homeForRole(user.role) : "/login"} replace />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}