import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Notices from "./Notices";
import Residents from "./Residents";
import Maintenance from "./Maintenance";
import Complaints from "./Complaints";
import Parking from "./Parking";
import SocietyEvents from "./SocietyEvents";
import Staff from "./Staff";
import Visitors from "./Visitors";
import Utility from "./Utility";
import "./Dashboard.css";

const API_BASE = "http://localhost:8080/societyhub/api";

const NAV_GROUPS = [
  {
    title: "Overview",
    items: [{ id: "overview", path: "/admin", label: "Command Center" }],
  },
  {
    title: "Community",
    items: [
      { id: "notices", path: "/admin/notices", label: "Notice Board" },
      { id: "residents", path: "/admin/residents", label: "Residents" },
      { id: "events", path: "/admin/events", label: "Society Events" },
    ],
  },
  {
    title: "Operations",
    items: [
      { id: "complaints", path: "/admin/complaints", label: "Complaints" },
      { id: "visitors", path: "/admin/visitors", label: "Visitors" },
      { id: "parking", path: "/admin/parking", label: "Parking" },
      { id: "staff", path: "/admin/staff", label: "Staff" },
      { id: "utility", path: "/admin/utility", label: "Utility" },
    ],
  },
  {
    title: "Finance",
    items: [
      {
        id: "maintenance",
        path: "/admin/maintenance",
        label: "Maintenance & Dues",
      },
    ],
  },
];

export default function Dashboard({ user, onLogout, embedded = false }) {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState("overview");
  const [notices, setNotices] = useState([]);
  const [residentsCount, setResidentsCount] = useState(null);
  const [pendingDuesTotal, setPendingDuesTotal] = useState(null);
  const [openComplaintsCount, setOpenComplaintsCount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiOnline, setApiOnline] = useState(true);
  const [lastSynced, setLastSynced] = useState("");

  const loadSummary = async () => {
    setLoading(true);
    let anyOk = false;

    try {
      const [noticesRes, residentsRes, maintenanceRes, complaintsRes] =
        await Promise.allSettled([
          fetch(`${API_BASE}/notices`),
          fetch(`${API_BASE}/residents`),
          fetch(`${API_BASE}/maintenance`),
          fetch(`${API_BASE}/complaints`),
        ]);

      if (noticesRes.status === "fulfilled" && noticesRes.value.ok) {
        anyOk = true;
        const data = await noticesRes.value.json();
        setNotices(Array.isArray(data) ? data : []);
      }

      if (residentsRes.status === "fulfilled" && residentsRes.value.ok) {
        anyOk = true;
        const data = await residentsRes.value.json();
        setResidentsCount(Array.isArray(data) ? data.length : (data.count ?? 0));
      }

      if (maintenanceRes.status === "fulfilled" && maintenanceRes.value.ok) {
        anyOk = true;
        const data = await maintenanceRes.value.json();
        const list = Array.isArray(data) ? data : [];
        const pending = list
          .filter((item) => (item.status || "").toLowerCase() !== "paid")
          .reduce(
            (sum, item) =>
              sum + Number(item.amount ?? item.due ?? item.dues ?? 0),
            0
          );
        setPendingDuesTotal(pending);
      }

      if (complaintsRes.status === "fulfilled" && complaintsRes.value.ok) {
        anyOk = true;
        const data = await complaintsRes.value.json();
        const list = Array.isArray(data) ? data : [];
        const openCount = list.filter(
          (item) => (item.status || "").toLowerCase() !== "resolved"
        ).length;
        setOpenComplaintsCount(openCount);
      }

      setApiOnline(anyOk);
      setLastSynced(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [activeView]);

  const openModule = (id, path) => {
    if (embedded) {
      navigate(path);
      return;
    }
    setActiveView(id);
  };

  const goBack = () => {
    setActiveView("overview");
    loadSummary();
  };

  if (!embedded) {
    if (activeView === "notices") return <Notices onBack={goBack} />;
    if (activeView === "residents") return <Residents onBack={goBack} />;
    if (activeView === "maintenance") return <Maintenance onBack={goBack} />;
    if (activeView === "complaints") return <Complaints onBack={goBack} />;
    if (activeView === "parking") return <Parking onBack={goBack} />;
    if (activeView === "events") return <SocietyEvents onBack={goBack} />;
    if (activeView === "staff") return <Staff onBack={goBack} />;
    if (activeView === "visitors") return <Visitors onBack={goBack} />;
    if (activeView === "utility") return <Utility onBack={goBack} />;
  }

  const displayName = user?.name || user?.email || "Admin";
  const initials = displayName
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join("");

  const getBadge = (id) => {
    if (id === "notices") return loading ? "…" : notices.length;
    if (id === "residents")
      return loading || residentsCount === null ? "…" : residentsCount;
    if (id === "complaints")
      return loading || openComplaintsCount === null ? "…" : openComplaintsCount;
    return null;
  };

  const content = (
    <>
      <header className="cdac-topbar">
        <div>
          <div className="cdac-eyebrow">
            <span
              className={`status-dot ${apiOnline ? "is-online" : "is-offline"}`}
            />
            {apiOnline ? "Tomcat 10.1 · API Connected" : "API Unreachable"}
            {lastSynced ? ` · Synced ${lastSynced}` : ""}
          </div>
          <h1>Command Center</h1>
        </div>

        <div className="cdac-topbar__actions">
          <button
            type="button"
            className="cdac-btn cdac-btn--ghost"
            onClick={loadSummary}
            disabled={loading}
          >
            {loading ? "Syncing..." : "Refresh"}
          </button>
          <button
            type="button"
            className="cdac-btn cdac-btn--primary"
            onClick={() => openModule("notices", "/admin/notices")}
          >
            + Publish Notice
          </button>
        </div>
      </header>

      <main className="cdac-main">
        <section className="cdac-kpis">
          <article className="kpi-card kpi-card--blue">
            <div className="kpi-card__head">
              <span>Active Notices</span>
              <span className="kpi-card__tag">Live</span>
            </div>
            <strong className="kpi-card__value">
              {loading ? "—" : notices.length}
            </strong>
            <button
              type="button"
              className="kpi-card__action"
              onClick={() => openModule("notices", "/admin/notices")}
            >
              Manage announcements →
            </button>
          </article>

          <article className="kpi-card kpi-card--indigo">
            <div className="kpi-card__head">
              <span>Registered Residents</span>
              <span className="kpi-card__tag">Directory</span>
            </div>
            <strong className="kpi-card__value">
              {residentsCount === null ? "—" : residentsCount}
            </strong>
            <button
              type="button"
              className="kpi-card__action"
              onClick={() => openModule("residents", "/admin/residents")}
            >
              Open directory →
            </button>
          </article>

          <article className="kpi-card kpi-card--amber">
            <div className="kpi-card__head">
              <span>Pending Dues</span>
              <span className="kpi-card__tag">Billing</span>
            </div>
            <strong className="kpi-card__value">
              {pendingDuesTotal === null
                ? "—"
                : `₹${pendingDuesTotal.toLocaleString("en-IN")}`}
            </strong>
            <button
              type="button"
              className="kpi-card__action"
              onClick={() => openModule("maintenance", "/admin/maintenance")}
            >
              Review ledger →
            </button>
          </article>

          <article className="kpi-card kpi-card--rose">
            <div className="kpi-card__head">
              <span>Open Complaints</span>
              <span className="kpi-card__tag">Helpdesk</span>
            </div>
            <strong className="kpi-card__value">
              {openComplaintsCount === null ? "—" : openComplaintsCount}
            </strong>
            <button
              type="button"
              className="kpi-card__action"
              onClick={() => openModule("complaints", "/admin/complaints")}
            >
              Resolve tickets →
            </button>
          </article>
        </section>

        <section className="cdac-grid">
          <div className="cdac-card">
            <div className="cdac-card__head">
              <div>
                <h2>Recent Notices</h2>
                <p>Latest broadcasts from the MySQL notice board</p>
              </div>
              <button
                type="button"
                className="cdac-link"
                onClick={() => openModule("notices", "/admin/notices")}
              >
                View all
              </button>
            </div>

            {loading ? (
              <p className="cdac-muted">Loading notices...</p>
            ) : notices.length === 0 ? (
              <p className="cdac-muted">No notices published yet.</p>
            ) : (
              <ul className="notice-feed">
                {notices.slice(0, 5).map((notice) => {
                  const prio = (notice.priority || "Medium").toLowerCase();
                  return (
                    <li key={notice.id} className="notice-feed__row">
                      <div>
                        <div className="notice-feed__title">{notice.title}</div>
                        <div className="notice-feed__meta">
                          {notice.category || "General"} ·{" "}
                          {notice.noticeDate || notice.notice_date || ""}
                        </div>
                      </div>
                      <span className={`prio-pill prio-pill--${prio}`}>
                        {notice.priority || "Medium"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="cdac-card">
            <div className="cdac-card__head">
              <div>
                <h2>Module Shortcuts</h2>
                <p>Jump straight into active society workflows</p>
              </div>
            </div>

            <div className="shortcut-list">
              {[
                {
                  id: "visitors",
                  path: "/admin/visitors",
                  title: "Gate & Visitor Logs",
                  sub: "Check-ins & passes",
                },
                {
                  id: "parking",
                  path: "/admin/parking",
                  title: "Parking Allocation",
                  sub: "Slots & vehicles",
                },
                {
                  id: "events",
                  path: "/admin/events",
                  title: "Society Events",
                  sub: "Festivals & meetings",
                },
                {
                  id: "staff",
                  path: "/admin/staff",
                  title: "Staff & Vendors",
                  sub: "Shifts & contacts",
                },
                {
                  id: "utility",
                  path: "/admin/utility",
                  title: "Utility Meters",
                  sub: "Water & power logs",
                },
              ].map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  className="shortcut-item"
                  onClick={() => openModule(mod.id, mod.path)}
                >
                  <div>
                    <div className="shortcut-item__title">{mod.title}</div>
                    <div className="shortcut-item__sub">{mod.sub}</div>
                  </div>
                  <span className="shortcut-item__arrow">→</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="cdac-shell">
      <aside className="cdac-sidebar">
        <div className="cdac-brand">
          <div className="cdac-brand__mark">SH</div>
          <div>
            <div className="cdac-brand__name">SocietyHub</div>
            <div className="cdac-brand__sub">PG-DAC Capstone</div>
          </div>
        </div>

        <nav className="cdac-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="cdac-nav__group">
              <div className="cdac-nav__title">{group.title}</div>
              {group.items.map((item) => {
                const badge = getBadge(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`cdac-nav__item ${
                      activeView === item.id ? "is-active" : ""
                    }`}
                    onClick={() => setActiveView(item.id)}
                  >
                    <span>{item.label}</span>
                    {badge !== null && (
                      <span className="cdac-nav__pill">{badge}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="cdac-sidebar__footer">
          <div className="cdac-profile">
            <div className="cdac-avatar">{initials || "AD"}</div>
            <div className="cdac-profile__meta">
              <div className="cdac-profile__name">{displayName}</div>
              <div className="cdac-profile__role">Society Admin</div>
            </div>
          </div>
          {onLogout && (
            <button type="button" className="cdac-logout" onClick={onLogout}>
              Sign out
            </button>
          )}
        </div>
      </aside>

      <div className="cdac-content">{content}</div>
    </div>
  );
}