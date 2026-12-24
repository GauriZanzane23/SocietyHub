import { useEffect, useMemo, useState } from "react";
import "./ResidentMaintenance.css";

const API_URL = "http://localhost:8080/societyhub/api/maintenance";

function normalizeFlat(value) {
  return String(value ?? "").trim().toLowerCase();
}

function ResidentMaintenance({ resident, onBack }) {
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [payments, setPayments] = useState([]);
  const [rawRecords, setRawRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaying, setIsPaying] = useState(false);
  const [error, setError] = useState("");

  const residentFlat = resident?.flat ?? "";
  const residentWing = resident?.wing ?? "";

  const loadPayments = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await fetch(API_URL);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const rows = Array.isArray(data) ? data : data.records ?? data.data ?? [];

      const matching = rows.filter(
        (item) =>
          normalizeFlat(item.flatNumber ?? item.flat_number ?? item.flatNo) ===
          normalizeFlat(residentFlat)
      );

      setRawRecords(matching);

      const formatted = matching.map((item) => {
        const rawMonth = String(item.month ?? item.description ?? "").trim();
        const displayMonth = /\b20\d{2}\b/.test(rawMonth)
          ? rawMonth
          : `${rawMonth || "Maintenance"} 2026`;

        const numericAmount =
          item.amount === null || item.amount === undefined || item.amount === ""
            ? null
            : Number(item.amount);

        const rawStatus = String(
          item.paymentStatus ?? item.payment_status ?? item.status ?? "Pending"
        ).trim();

        return {
          id: item.id,
          month: displayMonth,
          rawMonth,
          amount: Number.isFinite(numericAmount) ? numericAmount : null,
          status: rawStatus,
          dueDate: item.paymentDate || `10 ${displayMonth}`,
        };
      });

      setPayments(formatted);
    } catch (err) {
      console.error("Error loading maintenance:", err);
      setError("Could not load your maintenance records.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, [residentFlat]);

  const { pendingTotal, paidTotal, latestPendingMonth } = useMemo(() => {
    let pending = 0;
    let paid = 0;
    let pendingMonth = "None";

    for (const p of payments) {
      const amt = p.amount ?? 0;
      if (p.status.toLowerCase() === "pending") {
        pending += amt;
        if (pendingMonth === "None") pendingMonth = p.month;
      } else if (p.status.toLowerCase() === "paid") {
        paid += amt;
      }
    }

    return {
      pendingTotal: pending,
      paidTotal: paid,
      latestPendingMonth: pendingMonth,
    };
  }, [payments]);

  const handleConfirmPayment = async () => {
    if (!selectedPayment) return;
    if (!paymentMethod) {
      alert("Please select a payment method first.");
      return;
    }

    const sourceItem = rawRecords.find((r) => r.id === selectedPayment.id);
    const today = new Date().toISOString().slice(0, 10);

    const payload = {
      id: selectedPayment.id,
      residentName:
        sourceItem?.residentName ??
        sourceItem?.resident_name ??
        resident?.name ??
        "",
      flatNumber:
        sourceItem?.flatNumber ?? sourceItem?.flat_number ?? residentFlat,
      month: sourceItem?.month ?? selectedPayment.rawMonth,
      amount: selectedPayment.amount,
      paymentStatus: "Paid",
      paymentDate: today,
    };

    setIsPaying(true);
    try {
      const response = await fetch(`${API_URL}?id=${selectedPayment.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Payment update failed (${response.status}): ${text}`);
      }

      alert(`Payment successful via ${paymentMethod}!`);
      setSelectedPayment(null);
      setPaymentMethod("");
      await loadPayments();
    } catch (err) {
      console.error("Error updating payment:", err);
      alert("Could not record payment. Check Console and Tomcat logs.");
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="resident-maintenance-page">
      <div className="resident-maintenance-header">
        <button className="maintenance-back-button" onClick={onBack}>
          ← Back to Dashboard
        </button>
        <h1>My Maintenance</h1>
        <p>View your monthly maintenance charges and payment history.</p>
      </div>

      <div className="maintenance-summary">
        <div className="maintenance-summary-card">
          <span>Current Due</span>
          <strong>₹{pendingTotal.toLocaleString("en-IN")}</strong>
          <small>{latestPendingMonth}</small>
        </div>

        <div className="maintenance-summary-card">
          <span>Total Paid</span>
          <strong>₹{paidTotal.toLocaleString("en-IN")}</strong>
          <small>{payments.length} record(s)</small>
        </div>

        <div className="maintenance-summary-card">
          <span>Flat</span>
          <strong>{residentFlat || "-"}</strong>
          <small>{residentWing || "-"}</small>
        </div>
      </div>

      <div className="maintenance-history-card">
        <div className="maintenance-history-header">
          <div>
            <h2>Payment History</h2>
            <p>Your recent maintenance records</p>
          </div>
        </div>

        {isLoading ? (
          <p>Loading maintenance records...</p>
        ) : error ? (
          <p>{error}</p>
        ) : payments.length === 0 ? (
          <p>No maintenance records found for flat {residentFlat || "this unit"}.</p>
        ) : (
          <div className="maintenance-table-wrapper">
            <table className="maintenance-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => {
                  const isPending = payment.status.toLowerCase() === "pending";
                  return (
                    <tr key={payment.id}>
                      <td>
                        <strong>{payment.month}</strong>
                      </td>
                      <td>
                        {payment.amount !== null
                          ? `₹${payment.amount.toLocaleString("en-IN")}`
                          : "₹-"}
                      </td>
                      <td>{payment.dueDate}</td>
                      <td>
                        <span
                          className={`maintenance-status ${payment.status.toLowerCase()}`}
                        >
                          {payment.status}
                        </span>
                      </td>
                      <td>
                        {isPending ? (
                          <button
                            className="pay-maintenance-button"
                            onClick={() => {
                              setPaymentMethod("");
                              setSelectedPayment(payment);
                            }}
                          >
                            Pay Now
                          </button>
                        ) : (
                          <button
                            className="receipt-button"
                            onClick={() =>
                              alert(
                                `Receipt #${payment.id}\nFlat: ${residentFlat}\nMonth: ${payment.month}\nAmount: ₹${payment.amount ?? 0}\nStatus: ${payment.status}`
                              )
                            }
                          >
                            View Receipt
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedPayment && (
        <div className="payment-modal-overlay">
          <div className="payment-modal">
            <button
              className="payment-close-button"
              onClick={() => {
                setSelectedPayment(null);
                setPaymentMethod("");
              }}
            >
              ×
            </button>

            <h2>Pay Maintenance</h2>
            <p className="payment-subtitle">
              Complete your maintenance payment securely.
            </p>

            <div className="payment-summary">
              <div>
                <span>Month</span>
                <strong>{selectedPayment.month}</strong>
              </div>
              <div>
                <span>Flat</span>
                <strong>{residentFlat}</strong>
              </div>
              <div>
                <span>Amount</span>
                <strong>
                  {selectedPayment.amount !== null
                    ? `₹${selectedPayment.amount.toLocaleString("en-IN")}`
                    : "₹-"}
                </strong>
              </div>
            </div>

            <h3>Select Payment Method</h3>

            {["UPI", "CARD", "NET_BANKING"].map((method) => (
              <button
                key={method}
                type="button"
                className={`payment-method-button ${
                  paymentMethod === method ? "selected" : ""
                }`}
                onClick={() => setPaymentMethod(method)}
              >
                {method === "UPI" && "📱 UPI"}
                {method === "CARD" && "💳 Debit / Credit Card"}
                {method === "NET_BANKING" && "🏦 Net Banking"}
              </button>
            ))}

            <button
              type="button"
              className="confirm-payment-button"
              disabled={isPaying || !paymentMethod}
              onClick={handleConfirmPayment}
            >
              {isPaying ? "Processing..." : "Confirm Payment"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ResidentMaintenance;