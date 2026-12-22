import { useEffect, useState } from "react";
import { AlertTriangle, Clock, MapPin, Package, Store } from "lucide-react";
import { apiFetch } from "../api/client";

const STATUS_BADGES = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-sky-100 text-sky-800",
  ready_for_pickup: "bg-emerald-100 text-emerald-800",
  collected: "bg-slate-200 text-slate-700",
  cancelled: "bg-rose-100 text-rose-700",
};

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [complaintOrder, setComplaintOrder] = useState(null);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordRes, compRes] = await Promise.all([
        apiFetch("/api/orders/my"),
        apiFetch("/api/complaints/my"),
      ]);
      setOrders(ordRes.orders || []);
      setComplaints(compRes.complaints || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCancel = async (orderId) => {
    try {
      await apiFetch(`/api/orders/${orderId}/cancel`, { method: "PATCH" });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/complaints", {
        method: "POST",
        body: JSON.stringify({
          order_id: complaintOrder.id,
          shop_id: complaintOrder.shop_id,
          subject,
          description,
        }),
      });
      setComplaintOrder(null);
      setSubject("");
      setDescription("");
      setFeedbackMsg("Complaint submitted to Admin team for review.");
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl border bg-white" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          My Pickup Orders
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Present your 6-digit pickup code at the kirana store to collect your order.
        </p>
      </div>

      {feedbackMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
          {feedbackMsg}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          You have not placed any pickup orders yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {order.order_code}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                        STATUS_BADGES[order.status] || "bg-slate-100"
                      }`}
                    >
                      {order.status.replaceAll("_", " ")}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-brand-700">
                    <Store className="h-4 w-4" />
                    {order.shop_name}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {order.shop_address}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {order.pickup_slot}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {order.status !== "cancelled" && order.status !== "collected" && (
                    <div className="rounded-xl bg-brand-50 px-3.5 py-2 text-center border border-brand-200">
                      <div className="text-[10px] font-bold uppercase text-brand-700">
                        Pickup Code
                      </div>
                      <div className="text-base font-extrabold tracking-widest text-brand-900">
                        {order.pickup_code}
                      </div>
                    </div>
                  )}
                  <div className="text-right">
                    <div className="text-lg font-extrabold text-slate-900">
                      ₹{order.total_amount}
                    </div>
                    <div className="text-xs font-semibold text-emerald-700">
                      Saved ₹{order.total_savings}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-xs text-slate-700"
                  >
                    <span>
                      <Package className="mr-1.5 inline h-3.5 w-3.5 text-slate-400" />
                      {item.product_name} ({item.unit}) × {item.quantity}
                    </span>
                    <span className="font-semibold">₹{item.line_total}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                {["pending", "confirmed"].includes(order.status) && (
                  <button
                    onClick={() => handleCancel(order.id)}
                    className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Cancel Order
                  </button>
                )}
                <button
                  onClick={() => setComplaintOrder(order)}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                  Report Issue
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {complaints.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">My Reported Issues</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {complaints.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{c.subject}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-slate-700">
                    {c.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{c.description}</p>
                {c.admin_response && (
                  <div className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800">
                    <strong>Admin Note:</strong> {c.admin_response}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {complaintOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={submitComplaint}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
          >
            <h3 className="text-lg font-bold text-slate-900">
              Report Issue for {complaintOrder.order_code}
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subject
              </label>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Product quality or stock mismatch"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setComplaintOrder(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
              >
                Close
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Submit Complaint
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
