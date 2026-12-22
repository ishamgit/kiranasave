import { createContext, useContext, useEffect, useState } from "react";
import { apiFetch } from "../api/client";

const LocationContext = createContext(null);
const STORAGE_KEY = "kiranasave_location_v1";

const DEFAULT_LOCATION = {
  lat: 12.9784,
  lng: 77.6408,
  label: "Indiranagar, Bengaluru",
  radiusKm: 2,
  mode: "demo", // gps | search | demo | all
};

export function LocationProvider({ children }) {
  const [location, setLocation] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_LOCATION, ...JSON.parse(saved) } : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });
  const [detecting, setDetecting] = useState(false);
  const [geoError, setGeoError] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(location));
  }, [location]);

  const detectGPS = () => {
    setGeoError("");
    if (!navigator.geolocation) {
      setGeoError("Geolocation is not supported by your browser.");
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        let label = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        try {
          const rev = await apiFetch(`/api/geo/reverse?lat=${lat}&lng=${lng}`);
          if (rev.label) label = rev.label;
        } catch {
          // fallback to coordinates label
        }
        setLocation((prev) => ({
          ...prev,
          lat,
          lng,
          label,
          mode: "gps",
          radiusKm: prev.radiusKm > 0 ? prev.radiusKm : 2,
        }));
        setDetecting(false);
      },
      (err) => {
        setGeoError(err.message || "Unable to access GPS location.");
        setDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const searchAddresses = async (query) => {
    if (!query || query.trim().length < 2) return [];
    const res = await apiFetch(`/api/geo/search?q=${encodeURIComponent(query.trim())}`);
    return res.results || [];
  };

  const selectLocation = ({ lat, lng, label, mode = "search" }) => {
    setGeoError("");
    setLocation((prev) => ({
      ...prev,
      lat: Number(lat),
      lng: Number(lng),
      label,
      mode,
      radiusKm: prev.radiusKm > 0 ? prev.radiusKm : 2,
    }));
  };

  const setRadiusKm = (radiusKm) => {
    setLocation((prev) => ({
      ...prev,
      radiusKm: Number(radiusKm),
      mode: Number(radiusKm) === 0 ? "all" : prev.mode === "all" ? "demo" : prev.mode,
    }));
  };

  const useDemoArea = () => {
    setGeoError("");
    setLocation(DEFAULT_LOCATION);
  };

  const geoParams =
    location.radiusKm > 0 && location.lat != null && location.lng != null
      ? {
          lat: String(location.lat),
          lng: String(location.lng),
          radius_km: String(location.radiusKm),
        }
      : {};

  return (
    <LocationContext.Provider
      value={{
        location,
        geoParams,
        detecting,
        geoError,
        detectGPS,
        searchAddresses,
        selectLocation,
        setRadiusKm,
        useDemoArea,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationContext() {
  return useContext(LocationContext);
}
