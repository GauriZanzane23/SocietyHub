import { useEffect, useState } from "react";
import "./Notices.css";

const NOTICE_SERVICE_URL =
  import.meta.env.VITE_NOTICE_SERVICE_URL || "http://localhost:8081";
const MONOLITH_URL = "http://localhost:8080/societyhub";

const formatNotice = (notice) => ({
  id: notice.id,
  title: notice.title,
  category: notice.category || "General",
  date: notice.noticeDate || notice.date || "",
  priority: notice.priority || "Medium",
  description: notice.message ?? notice.description ?? "",
});

async function noticeRequest(path, options) {
  const bases = [NOTICE_SERVICE_URL, MONOLITH_URL].filter(
    (url, index, arr) => url && arr.indexOf(url) === index
  );

  let lastError;
  for (const base of bases) {
    try {
      const response = await fetch(`${base}${path}`, options);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from ${base}`);
      }
      if (response.status === 204) return null;
      return await response.json();
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

function Notices({ onBack }) {
  const [notices, setNotices] = useState([
    {
      id: 1,
      title: "Society Annual Meeting",
      category: "Meeting",
      date: "2026-09-25",
      priority: "High",
      description:
        "All residents are requested to attend the annual society meeting at the clubhouse.",
    },
    {
      id: 2,
      title: "Water Supply Maintenance",
      category: "Maintenance",
      date: "2026-09-22",
      priority: "Medium",
      description:
        "Water supply will remain unavailable from 10:00 AM to 1:00 PM due to maintenance work.",
    },
    {
      id: 3,
      title: "Ganesh Festival Celebration",
      category: "Event",
      date: "2026-09-28",
      priority: "Low",
      description:
        "Residents are invited to participate in the Ganesh Festival celebration in the society garden.",
    },
  ]);

  useEffect(() => {
    let active = true;

    noticeRequest("/api/notices")
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        setNotices(data.map(formatNotice));
      })
      .catch((error) => {
        console.error("Error loading notices:", error);
      });

    return () => {
      active = false;
    };
  }, []);

  const [formData, setFormData] = useState({
    title: "",
    category: "General",
    date: "",
    priority: "Medium",
    description: "",
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const payload = {
      title: formData.title,
      message: formData.description,
      noticeDate: formData.date,
    };

    try {
      const created = await noticeRequest("/api/notices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const savedNotice = formatNotice({
        ...payload,
        ...created,
        category: formData.category,
        priority: formData.priority,
        date: created?.noticeDate || formData.date,
      });

      setNotices((prev) => [savedNotice, ...prev]);
    } catch (error) {
      console.error("Error publishing notice:", error);
      const fallbackNotice = {
        id: Date.now(),
        ...formData,
      };
      setNotices((prev) => [fallbackNotice, ...prev]);
    }

    setFormData({
      title: "",
      category: "General",
      date: "",
      priority: "Medium",
      description: "",
    });
  };

  const deleteNotice = (id) => {
    setNotices((prev) => prev.filter((notice) => notice.id !== id));
  };

  const filteredNotices = notices.filter((notice) => {
    const matchesSearch =
      notice.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notice.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      categoryFilter === "All" || notice.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="notices-page">
      <div className="notices-header">
        <button className="back-button" onClick={onBack}>
          ← Back to Dashboard
        </button>

        <h1>Notices</h1>

        <p>Create and manage important society announcements for residents.</p>
      </div>

      <div className="notice-stats">
        <div className="notice-stat-card">
          <div className="notice-stat-icon">📢</div>

          <div>
            <span>Total Notices</span>
            <strong>{notices.length}</strong>
          </div>
        </div>

        <div className="notice-stat-card">
          <div className="notice-stat-icon">🔴</div>

          <div>
            <span>High Priority</span>
            <strong>
              {notices.filter((notice) => notice.priority === "High").length}
            </strong>
          </div>
        </div>

        <div className="notice-stat-card">
          <div className="notice-stat-icon">📅</div>

          <div>
            <span>Upcoming</span>
            <strong>
              {
                notices.filter(
                  (notice) =>
                    notice.date >= new Date().toISOString().split("T")[0]
                ).length
              }
            </strong>
          </div>
        </div>
      </div>

      <div className="notice-form-card">
        <h2>Create New Notice</h2>

        <form onSubmit={handleSubmit}>
          <div className="notice-form-grid">
            <div className="form-group">
              <label>Notice Title</label>

              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Enter notice title"
                required
              />
            </div>

            <div className="form-group">
              <label>Category</label>

              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
              >
                <option value="General">General</option>
                <option value="Meeting">Meeting</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Event">Event</option>
                <option value="Security">Security</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>

            <div className="form-group">
              <label>Date</label>

              <input
                type="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Priority</label>

              <select
                name="priority"
                value={formData.priority}
                onChange={handleChange}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label>Description</label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Write the notice details..."
                required
              />
            </div>
          </div>

          <button className="add-notice-button" type="submit">
            + Publish Notice
          </button>
        </form>
      </div>

      <div className="notice-list-card">
        <div className="notice-list-header">
          <div>
            <h2>Notice Board</h2>

            <p>Manage announcements published for residents.</p>
          </div>

          <div className="notice-filters">
            <input
              type="text"
              placeholder="Search notices..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="General">General</option>
              <option value="Meeting">Meeting</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Event">Event</option>
              <option value="Security">Security</option>
              <option value="Emergency">Emergency</option>
            </select>
          </div>
        </div>

        <div className="notice-grid">
          {filteredNotices.length === 0 ? (
            <div className="no-notices">No notices found.</div>
          ) : (
            filteredNotices.map((notice) => (
              <div className="notice-card" key={notice.id}>
                <div className="notice-card-top">
                  <span className="notice-category">{notice.category}</span>

                  <span
                    className={`notice-priority ${notice.priority.toLowerCase()}`}
                  >
                    {notice.priority}
                  </span>
                </div>

                <h3>{notice.title}</h3>

                <div className="notice-date">📅 {notice.date}</div>

                <p>{notice.description}</p>

                <button
                  className="delete-notice-button"
                  onClick={() => deleteNotice(notice.id)}
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Notices;