import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ExternalLink,
  Leaf,
  LogOut,
  Menu,
  Package,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { getActivePortal, getPortalUrl, PORTAL_META } from "../utils/portal";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const portal = getActivePortal();
  const meta = PORTAL_META[portal];

  const linkClass = ({ isActive }) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
      isActive
        ? "bg-brand-50 text-brand-700"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate(portal === "customer" ? "/" : "/auth");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm ${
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
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                {meta.name}
              </span>
              <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 sm:inline">
                {meta.badge}
              </span>
            </div>
            <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
              {meta.subtitle}
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {portal === "customer" && (
            <>
              <NavLink to="/" end className={linkClass}>
                Deals
              </NavLink>
              <NavLink to="/stores" className={linkClass}>
                <Store className="h-4 w-4" />
                Nearby Stores
              </NavLink>
              <NavLink to="/compare" className={linkClass}>
                <Scale className="h-4 w-4" />
                Compare Prices
              </NavLink>
              {user && (
                <NavLink to="/orders" className={linkClass}>
                  <Package className="h-4 w-4" />
                  My Orders
                </NavLink>
              )}
              <a
                href={getPortalUrl("store")}
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50"
              >
                Store Portal
                <ExternalLink className="h-3 w-3" />
              </a>
            </>
          )}

          {portal === "store" && (
            <>
              <NavLink to="/" end className={linkClass}>
                <Store className="h-4 w-4" />
                Store Dashboard
              </NavLink>
              <a
                href={getPortalUrl("customer")}
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"
              >
                Customer Marketplace
                <ExternalLink className="h-3 w-3" />
              </a>
            </>
          )}

          {portal === "admin" && (
            <>
              <NavLink to="/" end className={linkClass}>
                <ShieldCheck className="h-4 w-4" />
                Governance Console
              </NavLink>
              <a
                href={getPortalUrl("customer")}
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"
              >
                Customer Site
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={getPortalUrl("store")}
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50"
              >
                Store Domain
                <ExternalLink className="h-3 w-3" />
              </a>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {portal === "customer" && (
            <Link
              to="/cart"
              className="relative inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-brand-500 hover:text-brand-700"
            >
              <ShoppingBag className="h-4 w-4 text-brand-600" />
              <span className="hidden sm:inline">Cart</span>
              {totalItems > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs font-bold text-white">
                  {totalItems}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="hidden items-center gap-2 md:flex">
              <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-1.5">
                <User className="h-4 w-4 text-slate-600" />
                <div className="text-left leading-tight">
                  <div className="text-xs font-semibold text-slate-800">{user.name}</div>
                  <div className="text-[10px] uppercase tracking-wider text-brand-700 font-bold">
                    {user.role}
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 md:inline-flex"
            >
              Sign In
            </Link>
          )}

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden space-y-1">
          {portal === "customer" && (
            <>
              <NavLink to="/" end className={linkClass} onClick={() => setMobileOpen(false)}>
                Deals
              </NavLink>
              <NavLink to="/stores" className={linkClass} onClick={() => setMobileOpen(false)}>
                Nearby Stores
              </NavLink>
              <NavLink to="/compare" className={linkClass} onClick={() => setMobileOpen(false)}>
                Compare Prices
              </NavLink>
              {user && (
                <NavLink to="/orders" className={linkClass} onClick={() => setMobileOpen(false)}>
                  My Orders
                </NavLink>
              )}
            </>
          )}
          {portal !== "customer" && (
            <NavLink to="/" end className={linkClass} onClick={() => setMobileOpen(false)}>
              Dashboard
            </NavLink>
          )}
          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <button
                onClick={handleLogout}
                className="w-full rounded-xl bg-rose-50 px-3 py-2 text-left text-sm font-semibold text-rose-700"
              >
                Logout ({user.name})
              </button>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="block w-full rounded-xl bg-brand-600 px-3 py-2 text-center text-sm font-semibold text-white"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
