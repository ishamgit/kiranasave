import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

export default function MapRadiusView({
  centerLat,
  centerLng,
  radiusKm = 2,
  shops = [],
  height = "320px",
  onPickLocation = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([centerLat, centerLng], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e) => {
      if (onPickLocation) {
        onPickLocation(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      }
    };
    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
    };
  }, [onPickLocation]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || centerLat == null || centerLng == null) return;

    group.clearLayers();
    const zoom = radiusKm <= 1 ? 15 : radiusKm <= 2 ? 14 : radiusKm <= 5 ? 13 : 12;
    map.setView([centerLat, centerLng], onPickLocation ? 15 : zoom);

    // Center marker (customer location or selected shop pin)
    L.circleMarker([centerLat, centerLng], {
      radius: 9,
      color: "#065f46",
      weight: 3,
      fillColor: "#10b981",
      fillOpacity: 1,
    })
      .bindPopup(onPickLocation ? "Selected Store Pin" : "Your Location")
      .addTo(group);

    // Radius circle when showing 2km/etc zone
    if (!onPickLocation && radiusKm > 0) {
      L.circle([centerLat, centerLng], {
        radius: radiusKm * 1000,
        color: "#059669",
        weight: 2,
        dashArray: "6 6",
        fillColor: "#10b981",
        fillOpacity: 0.08,
      }).addTo(group);
    }

    // Verified store markers
    for (const shop of shops) {
      if (shop.latitude == null || shop.longitude == null) continue;
      L.circleMarker([shop.latitude, shop.longitude], {
        radius: 8,
        color: "#9a3412",
        weight: 2,
        fillColor: "#f59e0b",
        fillOpacity: 0.95,
      })
        .bindPopup(
          `<div style="font-family:sans-serif;min-width:160px">
            <strong>${shop.name}</strong><br/>
            <span style="font-size:12px;color:#475569">${shop.locality}</span><br/>
            ${
              shop.distance_km != null
                ? `<span style="font-size:12px;color:#047857;font-weight:bold">${shop.distance_km} km away</span><br/>`
                : ""
            }
            <a href="/stores/${shop.id}" style="font-size:12px;color:#059669;font-weight:bold">View ${shop.active_product_count || 0} deals →</a>
          </div>`
        )
        .addTo(group);
    }
  }, [centerLat, centerLng, radiusKm, shops, onPickLocation]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full overflow-hidden rounded-2xl border border-slate-200 z-0"
    />
  );
}
