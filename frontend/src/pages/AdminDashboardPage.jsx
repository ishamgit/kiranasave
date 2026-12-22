import { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { apiFetch } from "../api/client";

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [shops, setShops] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [tab, setTab] = useState("shops");
  const [loading, setLoading] = useState(true);
  const [sweepMsg, setSweepMsg] = useState("");

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ov, sh, us, pr, co] = await Promise.all([
        apiFetch("/api/admin/overview"),
        apiFetch("/api/admin/shops"),
        apiFetch("/api/admin/users"),
        apiFetch("/api/admin/products"),
        apiFetch("/api/admin/complaints"),
      ]);
      setOverview(ov);
      setShops(sh.shops || []);
      setUsers(us.users || []);
      setProducts(pr.products || []);
      setComplaints(co.complaints || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const verifyShop = async (shopId, status) => {
    const admin_notes = prompt(`Optional admin note for '${status}':`, "") ?? "";
    await apiFetch(`/api/admin/shops/${shopId}/verify`, {
      method: "PATCH",
      body: JSON.stringify({ verification_status: status, admin_notes }),
    });
    loadAll();
  };

  const toggleUser = async (userId) => {
    try {
      await apiFetch(`/api/admin/users/${userId}/toggle-active`, { method: "PATCH" });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleProduct = async (productId) => {
    await apiFetch(`/api/admin/products/${productId}/toggle-visibility`, {
      method: "PATCH",
    });
    loadAll();
  };

  const runExpirySweep = async () => {
    const res = await apiFetch("/api/admin/products/sweep-expired", {
      method: "POST",
    });
    setSweepMsg(`Expiry check complete: ${res.swept_count} product(s) marked unavailable.`);
    loadAll();
  };

  const updateComplaint = async (id, status) => {
    const admin_response = prompt("Enter resolution note for user:", "Reviewed by Admin") ?? "";
    await apiFetch(`/api/admin/complaints/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, admin_response }),
    });
    loadAll();
  };

  if (loading && !overview) {
    return <div className="h-64 animate-pulse rounded-2xl border bg-white" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
            <ShieldCheck className="h-4 w-4" />
            Platform Governance
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            KiranaSave Admin Console
          </h1>
        </div>

        <button
          onClick={runExpirySweep}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4 text-brand-600" />
          Run Expiry Validation Sweep
        </button>
      </div>

      {sweepMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          {sweepMsg}
        </div>
      )}

      {overview && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">Users</div>
            <div className="mt-1 text-2xl font-extrabold">{overview.users_total}</div>
            <div className="text-xs text-slate-500">
              {overview.customers_count} customers • {overview.shopkeepers_count} shops
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">Stores</div>
            <div className="mt-1 text-2xl font-extrabold">{overview.shops_verified}</div>
            <div className="text-xs text-amber-700 font-semibold">
              {overview.shops_pending} pending approval
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">Active Deals</div>
            <div className="mt-1 text-2xl font-extrabold text-brand-700">
              {overview.products_active}
            </div>
            <div className="text-xs text-slate-500">
              {overview.products_expired} expired hidden
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">Pickup Orders</div>
            <div className="mt-1 text-2xl font-extrabold">{overview.orders_total}</div>
          </div>
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">Open Complaints</div>
            <div className="mt-1 text-2xl font-extrabold text-rose-600">
              {overview.complaints_open}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        {[
          { id: "shops", label: `Shop Verification (${shops.length})` },
          { id: "products", label: `Product Listings (${products.length})` },
          { id: "users", label: `Users (${users.length})` },
          { id: "complaints", label: `Complaints (${complaints.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-bold ${
              tab === t.id
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "shops" && (
        <div className="space-y-3">
          {shops.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold text-slate-900">{s.name}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                      s.verification_status === "verified"
                        ? "bg-emerald-100 text-emerald-800"
                        : s.verification_status === "pending"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {s.verification_status}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Owner: {s.owner_name} • {s.address}, {s.locality} ({s.pincode}) • {s.phone}
                </div>
                {s.admin_notes && (
                  <div className="mt-1 text-xs text-slate-500">Note: {s.admin_notes}</div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {s.verification_status !== "verified" && (
                  <button
                    onClick={() => verifyShop(s.id, "verified")}
                    className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700"
                  >
                    Verify & Approve
                  </button>
                )}
                {s.verification_status !== "rejected" && (
                  <button
                    onClick={() => verifyShop(s.id, "rejected")}
                    className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
                  >
                    Reject
                  </button>
                )}
                {s.verification_status === "verified" && (
                  <button
                    onClick={() => verifyShop(s.id, "suspended")}
                    className="rounded-xl border border-amber-200 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-50"
                  >
                    Suspend
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "products" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Store</th>
                <th className="px-4 py-3">Pricing</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold">{p.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {p.shop_name} ({p.shop_locality})
                  </td>
                  <td className="px-4 py-3 text-xs">
                    ₹{p.selling_price} <span className="text-slate-400">MRP ₹{p.mrp}</span>
                  </td>
                  <td className="px-4 py-3 text-xs">{p.expiry_date}</td>
                  <td className="px-4 py-3">
                    {p.is_available ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        Visible
                      </span>
                    ) : (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                        {p.unavailable_reason || "Hidden"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggleProduct(p.id)}
                      className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold hover:bg-slate-50"
                    >
                      {p.is_available ? "Hide Listing" : "Restore"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-semibold">{u.name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{u.email}</td>
                  <td className="px-4 py-3 text-xs font-bold uppercase">{u.role}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    {u.locality || "-"} {u.pincode ? `(${u.pincode})` : ""}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        u.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {u.is_active ? "Active" : "Suspended"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== "admin" && (
                      <button
                        onClick={() => toggleUser(u.id)}
                        className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold hover:bg-slate-50"
                      >
                        {u.is_active ? "Deactivate" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "complaints" && (
        <div className="space-y-3">
          {complaints.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-white p-10 text-center text-sm text-slate-500">
              No complaints filed.
            </div>
          ) : (
            complaints.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-900">{c.subject}</span>
                    <span className="ml-2 text-xs text-slate-500">
                      by {c.user_name} ({c.user_email}) {c.shop_name ? `• Store: ${c.shop_name}` : ""}
                    </span>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold uppercase">
                    {c.status}
                  </span>
                </div>
                <p className="text-sm text-slate-600">{c.description}</p>
                {c.admin_response && (
                  <div className="rounded-xl bg-emerald-50 p-2.5 text-xs text-emerald-800">
                    <strong>Admin Response:</strong> {c.admin_response}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={() => updateComplaint(c.id, "in_review")}
                    className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold"
                  >
                    Mark In Review
                  </button>
                  <button
                    onClick={() => updateComplaint(c.id, "resolved")}
                    className="rounded-xl bg-brand-600 px-3 py-1 text-xs font-bold text-white"
                  >
                    Resolve
                  </button>
                  <button
                    onClick={() => updateComplaint(c.id, "dismissed")}
                    className="rounded-xl border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
