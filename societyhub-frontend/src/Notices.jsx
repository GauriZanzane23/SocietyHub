import { useEffect, useMemo, useState } from "react";
import "./Notices.css";

const API_URL = "http://localhost:8080/societyhub/api/notices";

const PRIORITY_STYLES = {
  High: "badge badge--high",
  Medium: "badge badge--medium",
  Low: "badge badge--low",
};

export default function Notices({ onBack }) {
  const [notices, setNotices] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [noticeCategory, setNoticeCategory] = useState("General");
  const [priority, setPriority] = useState("Medium");
  const [noticeDate, setNoticeDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const fetchNotices = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`Failed to load notices (${res.status})`);
      const data = await res.json();
      setNotices(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Could not fetch notices.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const categories = useMemo(() => {
    const set = new Set(["General", "Maintenance", "Events", "Security"]);
    notices.forEach((n) => n.category && set.add(n.category));
    return ["All", ...Array.from(set)];
  }, [notices]);

  const filteredNotices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notices.filter((n) => {
      const matchesCat = category === "All" || (n.category || "General") === category;
      const matchesText =
        !q ||
        (n.title || "").toLowerCase().includes(q) ||
        (n.message || "").toLowerCase().includes(q);
      return matchesCat && matchesText;
    });
  }, [notices, search, category]);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      setError("Please enter both a notice title and message.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
          category: noticeCategory,
          priority,
          noticeDate,
        }),
      });
      if (!res.ok) throw new Error(`Failed to publish notice (${res.status})`);
      setTitle("");
      setMessage("");
      setPriority("Medium");
      await fetchNotices();
    } catch (err) {
      setError(err.message || "Could not publish notice.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      const res = await fetch(`${API_URL}?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`Failed to delete notice (${res.status})`);
      setNotices((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setError(err.message || "Could not delete notice.");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
  };

  return (
    <div className="notices-page">
      <div className="notices-container">
        <button type="button" className="back-link" onClick={onBack}>
          ← Back to Dashboard
        </button>

        <header className="notices-header">
          <div>
            <h1>Notice Board</h1>
            <p>Manage announcements published for residents.</p>
          </div>
          <span className="notices-count">{filteredNotices.length} notices</span>
        </header>

        {error && <div className="alert alert--error">{error}</div>}

        <section className="panel toolbar">
          <input
            type="text"
            className="input toolbar__search"
            placeholder="Search notices..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="input toolbar__select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === "All" ? "All Categories" : cat}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn--ghost" onClick={clearFilters}>
            Reset
          </button>
        </section>

        <form className="panel notice-form" onSubmit={handlePublish}>
          <div className="notice-form__grid">
            <div className="field">
              <label htmlFor="notice-title">Title</label>
              <input
                id="notice-title"
                type="text"
                className="input"
                placeholder="e.g., Water Tank Cleaning"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="notice-category">Category</label>
              <select
                id="notice-category"
                className="input"
                value={noticeCategory}
                onChange={(e) => setNoticeCategory(e.target.value)}
              >
                <option value="General">General</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Events">Events</option>
                <option value="Security">Security</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="notice-priority">Priority</label>
              <select
                id="notice-priority"
                className="input"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="notice-date">Date</label>
              <input
                id="notice-date"
                type="date"
                className="input"
                value={noticeDate}
                onChange={(e) => setNoticeDate(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="notice-message">Message</label>
            <textarea
              id="notice-message"
              rows={3}
              className="input textarea"
              placeholder="Write announcement details for residents..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div className="notice-form__actions">
            <button type="submit" className="btn btn--primary" disabled={submitting}>
              {submitting ? "Publishing..." : "Publish Notice"}
            </button>
          </div>
        </form>

        <section className="notice-list">
          {loading ? (
            <div className="panel empty-state">Loading notices...</div>
          ) : filteredNotices.length === 0 ? (
            <div className="panel empty-state">No notices match your current filter.</div>
          ) : (
            filteredNotices.map((notice) => {
              const prio = notice.priority || "Medium";
              return (
                <article key={notice.id} className="panel notice-card">
                  <div className="notice-card__top">
                    <div className="notice-card__badges">
                      <span className="badge badge--category">
                        {notice.category || "General"}
                      </span>
                      <span className={PRIORITY_STYLES[prio] || "badge badge--medium"}>
                        {prio}
                      </span>
                    </div>
                    <span className="notice-card__date">
                      📅 {notice.noticeDate || notice.notice_date || ""}
                    </span>
                  </div>

                  <h2 className="notice-card__title">{notice.title}</h2>
                  <p className="notice-card__message">{notice.message}</p>

                  <div className="notice-card__footer">
                    <button
                      type="button"
                      className="btn btn--danger-outline"
                      onClick={() => handleDelete(notice.id)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
}