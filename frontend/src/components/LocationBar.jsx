import { useState } from "react";
import { Crosshair, MapPin, Navigation, Search } from "lucide-react";
import { useLocationContext } from "../context/LocationContext";

export default function LocationBar({ compact = false }) {
  const {
    location,
    detecting,
    geoError,
    detectGPS,
    searchAddresses,
    selectLocation,
    setRadiusKm,
    useDemoArea,
  } = useLocationContext();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      const list = await searchAddresses(query);
      setResults(list);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Navigation className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-800">
                {location.radiusKm > 0
                  ? `Showing Real Stores Within ${location.radiusKm} km`
                  : "Showing All Areas"}
              </span>
              {location.mode === "gps" && (
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  LIVE GPS
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <MapPin className="h-3.5 w-3.5 text-brand-600" />
              <span className="truncate max-w-xs sm:max-w-md">{location.label}</span>
              <span className="text-xs font-normal text-slate-500">
                ({location.lat.toFixed(4)}, {location.lng.toFixed(4)})
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={detectGPS}
            disabled={detecting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            <Crosshair className="h-3.5 w-3.5" />
            {detecting ? "Locating..." : "Use My GPS"}
          </button>

          <select
            value={location.radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none"
            aria-label="Pickup radius"
          >
            <option value={1}>Within 1 km</option>
            <option value={2}>Within 2 km (Default)</option>
            <option value={5}>Within 5 km</option>
            <option value={10}>Within 10 km</option>
            <option value={0}>All Distances</option>
          </select>

          {!compact && location.mode !== "demo" && (
            <button
              type="button"
              onClick={useDemoArea}
              className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-emerald-100"
            >
              Demo Area
            </button>
          )}
        </div>
      </div>

      {!compact && (
        <form onSubmit={handleSearch} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your real street, area, city, or pincode (e.g. Koramangala, Indiranagar, Mumbai)..."
              className="w-full rounded-xl border border-emerald-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-brand-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-brand-800 hover:bg-emerald-100"
          >
            {searching ? "Searching..." : "Set Address"}
          </button>
        </form>
      )}

      {results.length > 0 && (
        <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {results.map((r, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                selectLocation({
                  lat: r.lat,
                  lng: r.lng,
                  label: r.display_name.split(",").slice(0, 2).join(", "),
                  mode: "search",
                });
                setResults([]);
                setQuery("");
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-slate-700 hover:bg-emerald-50"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span className="truncate">{r.display_name}</span>
            </button>
          ))}
        </div>
      )}

      {geoError && (
        <p className="mt-2 text-xs font-semibold text-rose-700">{geoError}</p>
      )}
    </div>
  );
}
