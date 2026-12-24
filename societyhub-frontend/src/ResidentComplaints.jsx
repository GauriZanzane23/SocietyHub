import { useEffect, useState } from "react";
import "./ResidentComplaints.css";

const API_URL = "http://localhost:8080/societyhub/api/complaints";

function ResidentComplaints({ resident, onBack }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    priority: "Medium",
    description: "",
  });
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const normalizeComplaints = (data) => {
    const list = Array.isArray(data)
      ? data
      : data?.value ?? data?.complaints ?? [];

    return list.map((c) => ({
      id: c.id,
      residentName: c.residentName ?? c.resident_name ?? "",
      title: c.subject ?? c.title ?? "",
      description: c.description ?? "",
      category: c.category ?? "General",
      priority: c.priority ?? "Medium",
      status: c.status ?? "Pending",
      date: c.createdAt
        ? new Date(c.createdAt).toLocaleDateString("en-GB")
        : c.date ?? "",
    }));
  };

  const fetchComplaints = () => {
    setLoading(true);
    fetch(API_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setComplaints(normalizeComplaints(data));
      })
      .catch((error) => {
        console.error("Error loading complaints:", error);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleSubmit = () => {
    if (!formData.title.trim()) {
      alert("Please enter a complaint title.");
      return;
    }

    fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        residentName: resident?.name ?? "Resident",
        subject: formData.title.trim(),
        description: formData.description.trim(),
        status: "Pending",
      }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to submit complaint");
        }
        return response.text();
      })
      .then(() => {
        alert("Complaint submitted successfully!");
        setShowForm(false);
        setFormData({
          title: "",
          category: "",
          priority: "Medium",
          description: "",
        });
        fetchComplaints();
      })
      .catch((error) => {
        console.error("Error submitting complaint:", error);
        alert("Unable to submit complaint.");
      });
  };

  return (
    <div className="resident-complaints-page">
      <div className="resident-complaints-header">
        <button className="complaints-back-button" onClick={onBack}>
          ← Back to Dashboard
        </button>

        <h1>My Complaints</h1>
        <p>Raise and track complaints related to your flat and society.</p>
      </div>

      <div className="complaints-summary">
        <div className="complaint-summary-card">
          <span>Total Complaints</span>
          <strong>{complaints.length}</strong>
        </div>

        <div className="complaint-summary-card">
          <span>In Progress</span>
          <strong>
            {complaints.filter((c) => c.status === "In Progress").length}
          </strong>
        </div>

        <div className="complaint-summary-card">
          <span>Resolved</span>
          <strong>
            {complaints.filter((c) => c.status === "Resolved").length}
          </strong>
        </div>
      </div>

      {showForm && (
        <div className="complaint-form-overlay">
          <div className="complaint-form-card">
            <button
              className="complaint-form-close"
              onClick={() => setShowForm(false)}
            >
              ×
            </button>

            <h2>Raise a Complaint</h2>
            <p>Submit a complaint to the society management.</p>

            <label>Complaint Title</label>
            <input
              type="text"
              placeholder="e.g. Water leakage"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
            />

            <label>Category</label>
            <select
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
            >
              <option value="" disabled>
                Select category
              </option>
              <option>Plumbing</option>
              <option>Electrical</option>
              <option>Cleaning</option>
              <option>Security</option>
              <option>Parking</option>
              <option>Other</option>
            </select>

            <label>Priority</label>
            <select
              value={formData.priority}
              onChange={(e) =>
                setFormData({ ...formData, priority: e.target.value })
              }
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>

            <label>Description</label>
            <textarea
              rows="4"
              placeholder="Describe your complaint..."
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />

            <button
              className="submit-complaint-button"
              onClick={handleSubmit}
            >
              Submit Complaint
            </button>
          </div>
        </div>
      )}

      <div className="resident-complaints-card">
        <div className="resident-complaints-card-header">
          <div>
            <h2>Complaint History</h2>
            <p>
              Complaints raised for {resident?.flat}, {resident?.wing}
            </p>
          </div>

          <button
            className="raise-complaint-button"
            onClick={() => setShowForm(true)}
          >
            + Raise Complaint
          </button>
        </div>

        <div className="resident-complaints-list">
          {loading ? (
            <p>Loading complaints...</p>
          ) : complaints.length === 0 ? (
            <p>No complaints found.</p>
          ) : (
            complaints.map((complaint) => (
              <div
                className="resident-complaint-item"
                key={complaint.id}
              >
                <div className="complaint-icon">🛠️</div>

                <div className="complaint-content">
                  <h3>{complaint.title}</h3>
                  <div className="complaint-meta">
                    <span>{complaint.category}</span>
                    <span>{complaint.priority} Priority</span>
                    {complaint.date && <span>{complaint.date}</span>}
                  </div>
                </div>

                <span
                  className={`resident-complaint-status ${complaint.status
                    .toLowerCase()
                    .replace(" ", "-")}`}
                >
                  {complaint.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default ResidentComplaints;