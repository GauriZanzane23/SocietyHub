import { NavLink, Outlet, useNavigate } from "react-router-dom";
import "../Dashboard.css";

const NAV_GROUPS = [
  {
    title: "Overview",
    items: [{ to: "/admin", label: "Command Center", end: true }],
  },
  {
    title: "Community",
    items: [
      { to: "/admin/notices", label: "Notice Board" },
      { to: "/admin/residents", label: "Residents" },
      { to: "/admin/events", label: "Society Events" },
    ],
  },
  {
    title: "Operations",
    items: [
      { to: "/admin/complaints", label: "Complaints" },
      { to: "/admin/visitors", label: "Visitors" },
      { to: "/admin/parking", label: "Parking" },
      { to: "/admin/staff", label: "Staff" },
      { to: "/admin/utility", label: "Utility" },
    ],
  },
  {
    title: "Finance",
    items: [{ to: "/admin/maintenance", label: "Maintenance & Dues" }],
  },
];

export default function AdminLayout({ user, onLogout }) {
  const navigate = useNavigate();
  const displayName = user?.name || user?.email || "Admin";
  const initials = displayName
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join("");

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
              {group.items.map((item) => (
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
          ))}

          <div className="cdac-nav__group">
            <div className="cdac-nav__title">Interfaces</div>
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
        </nav>

        <div className="cdac-sidebar__footer">
          <div className="cdac-profile">
            <div className="cdac-avatar">{initials || "AD"}</div>
            <div className="cdac-profile__meta">
              <div className="cdac-profile__name">{displayName}</div>
              <div className="cdac-profile__role">
                {user?.demo ? "Admin (Demo)" : "Society Admin"}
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
        <Outlet />
      </div>
    </div>
  );
}