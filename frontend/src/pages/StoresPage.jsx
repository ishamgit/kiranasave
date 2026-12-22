import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, MapPin, Phone, Search, ShieldCheck, Store } from "lucide-react";
import { apiFetch } from "../api/client";
import LocationBar from "../components/LocationBar";
import MapRadiusView from "../components/MapRadiusView";
import { useLocationContext } from "../context/LocationContext";

export default function StoresPage() {
  const { location, geoParams } = useLocationContext();
  const [shops, setShops] = useState([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams(geoParams);
    if (q.trim()) params.set("q", q.trim());

    apiFetch(`/api/shops?${params.toString()}`)
      .then((res) => setShops(res.shops || []))
      .catch(() => setShops([]))
      .finally(() => setLoading(false));
  }, [q, location]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Nearby Verified Kirana Stores
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Real stores within your pickup radius for direct in-store grocery collection.
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter store name or street..."
            className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500"
          />
        </div>
      </div>

      <LocationBar />

      {/* Interactive 2 km Radius Map */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <MapRadiusView
          centerLat={location.lat}
          centerLng={location.lng}
          radiusKm={location.radiusKm}
          shops={shops}
          height="320px"
        />
        <p className="mt-2 px-1 text-xs text-slate-500">
          Green dot: your selected location • Dashed ring: {location.radiusKm > 0 ? `${location.radiusKm} km pickup radius` : "all areas"} • Amber pins: verified kirana stores (click any pin to visit store).
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl border bg-white" />
          ))}
        </div>
      ) : shops.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No verified stores within {location.radiusKm} km of {location.label}. Try expanding the radius or registering a store in this area.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shops.map((shop) => (
            <Link
              key={shop.id}
              to={`/stores/${shop.id}`}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Store className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {shop.distance_km != null && (
                      <span className="rounded-full bg-brand-600 px-2.5 py-1 text-xs font-bold text-white">
                        {shop.distance_km} km
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  </div>
                </div>

                <h2 className="mt-3 text-lg font-bold text-slate-900">{shop.name}</h2>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {shop.description || "Local kirana store offering surplus and near-expiry discounts."}
                </p>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                      {shop.address}, {shop.locality} - {shop.pincode}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{shop.opening_hours}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{shop.phone}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-brand-700">
                  {shop.active_product_count || 0} active discounted items
                </span>
                <span className="text-xs font-bold text-slate-800">
                  Visit Store →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
