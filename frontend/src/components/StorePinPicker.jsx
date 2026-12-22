import { useState } from "react";
import { Crosshair, Search } from "lucide-react";
import { apiFetch } from "../api/client";
import MapRadiusView from "./MapRadiusView";

export default function StorePinPicker({
  latitude,
  longitude,
  addressQuery = "",
  onChange,
}) {
  const [detecting, setDetecting] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const activeLat = latitude !== "" && latitude != null ? Number(latitude) : 12.9784;
  const activeLng = longitude !== "" && longitude != null ? Number(longitude) : 77.6408;

  const detectStoreGPS = () => {
    setError("");
    if (!navigator.geolocation) {
      setError("Browser geolocation is unavailable.");
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange(
          Number(pos.coords.latitude.toFixed(6)),
          Number(pos.coords.longitude.toFixed(6))
        );
        setDetecting(false);
      },
      (err) => {
        setError(err.message || "Unable to fetch store GPS.");
        setDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const geocodeAddress = async () => {
    if (!addressQuery || addressQuery.trim().length < 3) {
      setError("Enter street address or locality first to locate on map.");
      return;
    }
    setError("");
    setSearching(true);
    try {
      const res = await apiFetch(
        `/api/geo/search?q=${encodeURIComponent(addressQuery.trim())}`
      );
      if (res.results && res.results.length > 0) {
        onChange(
          Number(res.results[0].lat.toFixed(6)),
          Number(res.results[0].lng.toFixed(6))
        );
      } else {
        setError("Address not found. Try clicking directly on the map.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700">
          Store Pin Location (Required for 2 km customer discovery)
        </span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={detectStoreGPS}
            disabled={detecting}
            className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            <Crosshair className="h-3 w-3" />
            {detecting ? "Detecting..." : "Detect Store GPS"}
          </button>
          <button
            type="button"
            onClick={geocodeAddress}
            disabled={searching}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            <Search className="h-3 w-3" />
            {searching ? "Finding..." : "Find from Address"}
          </button>
        </div>
      </div>

      <MapRadiusView
        centerLat={activeLat}
        centerLng={activeLng}
        height="200px"
        onPickLocation={(lat, lng) => onChange(lat, lng)}
      />

      <div className="grid grid-cols-2 gap-2">
        <input
          type="number"
          step="any"
          required
          placeholder="Latitude"
          value={latitude ?? ""}
          onChange={(e) => onChange(e.target.value, longitude ?? "")}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
        />
        <input
          type="number"
          step="any"
          required
          placeholder="Longitude"
          value={longitude ?? ""}
          onChange={(e) => onChange(latitude ?? "", e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
        />
      </div>
      <p className="text-[11px] text-slate-500">
        Click anywhere on the map or use Detect Store GPS to pin your exact storefront.
      </p>
      {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}
    </div>
  );
}
