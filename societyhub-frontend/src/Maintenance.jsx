import { useEffect, useState } from "react";
import "./Maintenance.css";

const API_URL = "http://localhost:8080/societyhub/api/maintenance";

const emptyForm = {
  residentName: "",
  flatNumber: "",
  month: "",
  amount: "",
  paymentStatus: "Pending",
  paymentDate: "",
};

function formatMaintenanceItem(item) {
  const rawDate = item.paymentDate ?? item.payment_date ?? "";
  const cleanDate =
    rawDate === "null" || rawDate === null ? "" : String(rawDate).trim();

  return {
    id: item.id,
    residentName:
      item.residentName ?? item.resident_name ?? item.title ?? "-",
    flatNumber:
      item.flatNumber ?? item.flat_number ?? item.flatNo ?? "-",
    month:
      item.month ?? item.description ?? "-",
    amount:
      item.amount !== undefined && item.amount !== null && item.amount !== ""
        ? item.amount
        : "-",
    paymentStatus:
      item.paymentStatus ?? item.payment_status ?? item.status ?? "Pending",
    paymentDate: cleanDate,
  };
}

function Maintenance({ onBack }) {
  const [maintenance, setMaintenance] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const loadMaintenance = async () => {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const rows = Array.isArray(data) ? data : data.records ?? data.data ?? [];
      setMaintenance(rows.map(formatMaintenanceItem));
    } catch (error) {
      console.error("Error loading maintenance:", error);
    }
  };

  useEffect(() => {
    loadMaintenance();
  }, []);

  const handleChange = (event) => {
    setFormData((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleEditClick = (item) => {
    setEditingId(item.id);
    setFormData({
      residentName: item.residentName === "-" ? "" : item.residentName,
      flatNumber: item.flatNumber === "-" ? "" : item.flatNumber,
      month: item.month === "-" ? "" : item.month,
      amount: item.amount === "-" ? "" : String(item.amount),
      paymentStatus: item.paymentStatus || "Pending",
      paymentDate: item.paymentDate ? item.paymentDate.slice(0, 10) : "",
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData(emptyForm);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this maintenance record?")) return;

    try {
      const response = await fetch(`${API_URL}?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Delete failed (${response.status}): ${errorText}`);
      }

      if (editingId === id) {
        handleCancelEdit();
      }
      await loadMaintenance();
    } catch (error) {
      console.error("Error deleting maintenance:", error);
      alert("Could not delete maintenance record.");
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);

    const isEditing = editingId !== null;
    const payload = {
      ...(isEditing ? { id: editingId } : {}),
      residentName: formData.residentName.trim(),
      flatNumber: formData.flatNumber.trim(),
      month: formData.month,
      amount: formData.amount === "" ? null : Number(formData.amount),
      paymentStatus: formData.paymentStatus,
      paymentDate: formData.paymentDate || null,
    };

    try {
      const url = isEditing ? `${API_URL}?id=${editingId}` : API_URL;
      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Save failed (${response.status}): ${errorText}`);
      }

      await loadMaintenance();
      handleCancelEdit();
    } catch (error) {
      console.error("Error saving maintenance:", error);
      alert("Could not save maintenance record. Check Console and Tomcat logs.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="maintenance-page">
      <div className="page-header">
        <button className="back-button" onClick={onBack}>
          ← Back to Dashboard
        </button>
        <div>
          <p className="page-label">SOCIETY FINANCE</p>
          <h1>Maintenance Management</h1>
          <p>Manage monthly maintenance payments and payment status.</p>
        </div>
      </div>

      <div className="maintenance-layout">
        <div className="maintenance-form-card">
          <div className="card-header">
            <h2>{editingId !== null ? "Edit Maintenance" : "Add Maintenance"}</h2>
            <span>{editingId !== null ? "✎" : "+"}</span>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Resident Name</label>
              <input
                type="text"
                name="residentName"
                value={formData.residentName}
                onChange={handleChange}
                placeholder="Enter resident name"
                required
              />
            </div>

            <div className="form-group">
              <label>Flat Number</label>
              <input
                type="text"
                name="flatNumber"
                value={formData.flatNumber}
                onChange={handleChange}
                placeholder="Example: A-101"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Month</label>
                <select
                  name="month"
                  value={formData.month}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select month</option>
                  <option value="January">January</option>
                  <option value="February">February</option>
                  <option value="March">March</option>
                  <option value="April">April</option>
                  <option value="May">May</option>
                  <option value="June">June</option>
                  <option value="July">July</option>
                  <option value="August">August</option>
                  <option value="September">September</option>
                  <option value="October">October</option>
                  <option value="November">November</option>
                  <option value="December">December</option>
                </select>
              </div>

              <div className="form-group">
                <label>Amount</label>
                <input
                  type="number"
                  name="amount"
                  value={formData.amount}
                  onChange={handleChange}
                  placeholder="₹ Amount"
                  min="0"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Payment Status</label>
              <select
                name="paymentStatus"
                value={formData.paymentStatus}
                onChange={handleChange}
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>
            </div>

            <div className="form-group">
              <label>Payment Date</label>
              <input
                type="date"
                name="paymentDate"
                value={formData.paymentDate}
                onChange={handleChange}
              />
            </div>

            <div className="form-actions">
              <button
                className="save-button"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting
                  ? "Saving..."
                  : editingId !== null
                  ? "Update Maintenance"
                  : "+ Add Maintenance"}
              </button>

              {editingId !== null && (
                <button
                  type="button"
                  className="cancel-button"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="maintenance-table-card">
          <div className="card-header table-header">
            <div>
              <h2>Maintenance Records</h2>
              <p>Monthly payment records</p>
            </div>

            <span className="record-count">{maintenance.length} Records</span>
          </div>

          {maintenance.length === 0 ? (
            <div className="empty-maintenance">
              <div className="empty-maintenance-icon">💰</div>
              <h3>No maintenance records</h3>
              <p>Add a maintenance payment using the form.</p>
            </div>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Resident</th>
                    <th>Flat</th>
                    <th>Month</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Payment Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {maintenance.map((item, index) => (
                    <tr key={item.id ?? index}>
                      <td>
                        <strong>{item.residentName}</strong>
                      </td>
                      <td>{item.flatNumber}</td>
                      <td>{item.month}</td>
                      <td>{item.amount === "-" ? "₹-" : `₹${item.amount}`}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            String(item.paymentStatus).toLowerCase() === "paid"
                              ? "paid"
                              : "pending"
                          }`}
                        >
                          {item.paymentStatus}
                        </span>
                      </td>
                      <td>{item.paymentDate || "-"}</td>
                      <td className="action-buttons">
                        <button
                          type="button"
                          className="edit-button"
                          onClick={() => handleEditClick(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="delete-button"
                          onClick={() => handleDelete(item.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Maintenance;