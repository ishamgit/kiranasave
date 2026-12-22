import { useEffect, useState } from "react";
import { Award, MapPin, Scale, Search, ShoppingCart, Store } from "lucide-react";
import { apiFetch } from "../api/client";
import LocationBar from "../components/LocationBar";
import { useCart } from "../context/CartContext";
import { useLocationContext } from "../context/LocationContext";

export default function ComparePricesPage() {
  const { location, geoParams } = useLocationContext();
  const [comparisons, setComparisons] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams(geoParams);
    if (q.trim()) params.set("q", q.trim());

    apiFetch(`/api/products/compare?${params.toString()}`)
      .then((res) => setComparisons(res.comparisons || []))
      .catch(() => setComparisons([]))
      .finally(() => setLoading(false));
  }, [q, location]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
            <Scale className="h-4 w-4" />
            Smart Price Comparison
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            Compare Prices Across Nearby Kirana Stores
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare identical products from verified stores within your pickup radius before reserving.
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Compare e.g. Milk, Atta..."
            className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500"
          />
        </div>
      </div>

      <LocationBar compact />

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl border bg-white" />
          ))}
        </div>
      ) : comparisons.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No multi-store matches found within {location.radiusKm} km of {location.label}. Try searching a specific item or expanding the radius.
        </div>
      ) : (
        <div className="space-y-6">
          {comparisons.map((group) => (
            <div
              key={group.product_key}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {group.product_name}{" "}
                    <span className="text-sm font-medium text-slate-500">
                      ({group.unit})
                    </span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    {group.category} • MRP ₹{group.mrp}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    Lowest: ₹{group.best_price}
                  </span>
                  {group.price_spread > 0 && (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                      Save up to ₹{group.price_spread} extra
                    </span>
                  )}
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {group.offers.map((offer, idx) => (
                  <div
                    key={offer.id}
                    className="flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Store className="h-4 w-4 text-brand-600" />
                        <span className="font-bold text-slate-900">{offer.shop_name}</span>
                        {idx === 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            <Award className="h-3 w-3" />
                            Best Price
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {offer.distance_km != null
                            ? `${offer.distance_km} km away (${offer.shop_locality})`
                            : `${offer.shop_locality} (${offer.shop_pincode})`}
                        </span>
                        <span>Expires: {offer.expiry_date} ({offer.days_to_expiry}d left)</span>
                        <span>{offer.stock_quantity} left</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-lg font-extrabold text-slate-900">
                          ₹{offer.selling_price}
                        </div>
                        <div className="text-xs font-semibold text-emerald-700">
                          {offer.discount_percent}% off MRP
                        </div>
                      </div>
                      <button
                        onClick={() => addItem(offer, 1)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
