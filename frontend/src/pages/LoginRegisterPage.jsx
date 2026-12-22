import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Leaf, ShieldCheck, Store } from "lucide-react";
import StorePinPicker from "../components/StorePinPicker";
import { useAuth } from "../context/AuthContext";
import { getActivePortal, PORTAL_META } from "../utils/portal";

const DEMO_BY_PORTAL = {
  customer: [
    { label: "Customer (Priya)", email: "priya@kiranasave.in", pass: "cust123" },
    { label: "Customer (Karthik)", email: "karthik@kiranasave.in", pass: "cust123" },
  ],
  store: [
    { label: "Verified Store (Ramesh)", email: "ramesh@kiranasave.in", pass: "shop123" },
    { label: "Verified Store (Meena)", email: "meena@kiranasave.in", pass: "shop123" },
    { label: "Pending Store (Suresh)", email: "suresh@kiranasave.in", pass: "shop123" },
  ],
  admin: [
    { label: "Admin (Aarav)", email: "admin@kiranasave.in", pass: "admin123" },
  ],
};

export default function LoginRegisterPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next");

  const portal = getActivePortal();
  const meta = PORTAL_META[portal];
  const canRegister = portal !== "admin";
  const demoAccounts = DEMO_BY_PORTAL[portal] || [];

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    locality: "Indiranagar",
    pincode: "560038",
    shopName: "",
    shopAddress: "",
    shopDescription: "",
    openingHours: "8:00 AM - 9:30 PM",
    latitude: 12.9784,
    longitude: 77.6408,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login" || !canRegister) {
        await login(form.email, form.password);
        navigate(nextPath || "/");
      } else {
        const payload = {
          name: form.name,
          email: form.email,
          password: form.password,
          phone: form.phone,
          locality: form.locality,
          pincode: form.pincode,
          role: meta.role,
        };
        if (portal === "store") {
          payload.shop = {
            name: form.shopName,
            address: form.shopAddress,
            description: form.shopDescription,
            locality: form.locality,
            pincode: form.pincode,
            phone: form.phone,
            opening_hours: form.openingHours,
            latitude: Number(form.latitude),
            longitude: Number(form.longitude),
          };
        }
        await register(payload);
        navigate(nextPath || "/");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (email, password) => {
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(nextPath || "/");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex items-center gap-2.5">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${
            portal === "admin"
              ? "bg-slate-900"
              : portal === "store"
              ? "bg-amber-600"
              : "bg-brand-600"
          }`}
        >
          {portal === "admin" ? (
            <ShieldCheck className="h-5 w-5" />
          ) : portal === "store" ? (
            <Store className="h-5 w-5" />
          ) : (
            <Leaf className="h-5 w-5" />
          )}
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            {mode === "login"
              ? `Sign in to ${meta.name}`
              : portal === "store"
              ? "Register Your Kirana Store"
              : "Create Customer Account"}
          </h1>
          <p className="text-xs text-slate-500">{meta.subtitle}</p>
        </div>
      </div>

      {canRegister && (
        <div className="mt-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`rounded-lg py-2 transition ${
              mode === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`rounded-lg py-2 transition ${
              mode === "register" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            {portal === "store" ? "Register Store" : "Register"}
          </button>
        </div>
      )}

      {mode === "login" && demoAccounts.length > 0 && (
        <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            Quick Demo Sign-In ({meta.badge})
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => quickLogin(acc.email, acc.pass)}
                className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        {mode === "register" && canRegister && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              {portal === "store" ? "Owner Full Name" : "Full Name"}
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Email Address
          </label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Password
          </label>
          <input
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        {mode === "register" && canRegister && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pincode
                </label>
                <input
                  required
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Local Area / Locality
              </label>
              <input
                required
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            {portal === "store" && (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-bold uppercase text-slate-700">
                  Kirana Store Details (Admin verification required before adding products)
                </div>
                <input
                  required
                  placeholder="Store Name"
                  value={form.shopName}
                  onChange={(e) => setForm({ ...form, shopName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Full Street Address"
                  value={form.shopAddress}
                  onChange={(e) => setForm({ ...form, shopAddress: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <input
                  placeholder="Opening Hours (e.g., 8:00 AM - 9:30 PM)"
                  value={form.openingHours}
                  onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
                <StorePinPicker
                  latitude={form.latitude}
                  longitude={form.longitude}
                  addressQuery={`${form.shopAddress} ${form.locality} ${form.pincode}`}
                  onChange={(lat, lng) =>
                    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                  }
                />
              </div>
            )}
          </>
        )}

        {error && (
          <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
        >
          {submitting
            ? "Please wait..."
            : mode === "login"
            ? "Sign In"
            : portal === "store"
            ? "Register Store"
            : "Create Account"}
        </button>
      </form>
    </div>
  );
}
