import { Clock, MapPin, Plus, ShoppingCart, Store } from "lucide-react";
import { Link } from "react-router-dom";
import { resolveAssetUrl } from "../api/client";
import { useCart } from "../context/CartContext";

const LISTING_LABELS = {
  near_expiry: { text: "Near Expiry", cls: "bg-amber-100 text-amber-800 border-amber-200" },
  surplus: { text: "Surplus Stock", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  slow_moving: { text: "Slow Moving", cls: "bg-sky-100 text-sky-800 border-sky-200" },
};

export default function ProductCard({ product }) {
  const { items, addItem, updateQuantity } = useCart();
  const cartEntry = items.find((i) => i.product.id === product.id);
  const badge = LISTING_LABELS[product.listing_type] || LISTING_LABELS.near_expiry;

  const urgentExpiry = product.days_to_expiry <= 5;
  const expiryText =
    product.days_to_expiry === 0
      ? "Expires today"
      : product.days_to_expiry === 1
      ? "Expires tomorrow"
      : `${product.days_to_expiry} days left`;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative h-44 w-full overflow-hidden bg-slate-100">
        {product.image_url ? (
          <img
            src={resolveAssetUrl(product.image_url)}
            alt={product.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-amber-50 text-emerald-700 font-semibold text-sm">
            {product.category}
          </div>
        )}

        {product.discount_percent > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow">
            {product.discount_percent}% OFF
          </span>
        )}
        <span
          className={`absolute right-3 top-3 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
        >
          {badge.text}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate font-medium text-brand-700">{product.category}</span>
          <span className="shrink-0 font-medium">{product.unit}</span>
        </div>

        <h3 className="line-clamp-2 text-base font-bold text-slate-900">
          {product.name}
        </h3>

        <Link
          to={`/stores/${product.shop_id}`}
          className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600 hover:text-brand-700"
        >
          <Store className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate font-medium">{product.shop_name}</span>
          <span className="text-slate-300">•</span>
          <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="truncate">
            {product.distance_km != null ? `${product.distance_km} km` : product.shop_locality}
          </span>
        </Link>

        <div className="mt-3 flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold ${
              urgentExpiry
                ? "bg-amber-50 text-amber-800 border border-amber-200"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {expiryText}
          </span>
          <span className="text-xs text-slate-500">
            Exp: {product.expiry_date}
          </span>
        </div>

        <div className="mt-auto pt-4 flex items-end justify-between border-t border-slate-100 mt-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-slate-900">
                ₹{product.selling_price}
              </span>
              {product.mrp > product.selling_price && (
                <span className="text-xs text-slate-400 line-through">
                  MRP ₹{product.mrp}
                </span>
              )}
            </div>
            <p className="text-[11px] font-medium text-slate-500">
              {product.stock_quantity} in stock • Store pickup
            </p>
          </div>

          {cartEntry ? (
            <div className="flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-2 py-1">
              <button
                onClick={() => updateQuantity(product.id, cartEntry.quantity - 1)}
                className="h-6 w-6 rounded-lg bg-white text-sm font-bold text-brand-700 shadow-sm hover:bg-brand-100"
              >
                -
              </button>
              <span className="w-5 text-center text-xs font-bold text-brand-900">
                {cartEntry.quantity}
              </span>
              <button
                onClick={() => updateQuantity(product.id, cartEntry.quantity + 1)}
                disabled={cartEntry.quantity >= product.stock_quantity}
                className="h-6 w-6 rounded-lg bg-brand-600 text-sm font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-40"
              >
                +
              </button>
            </div>
          ) : (
            <button
              onClick={() => addItem(product, 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              Add
              <Plus className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
