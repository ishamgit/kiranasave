import json
import urllib.parse
import urllib.request
from flask import Blueprint, jsonify, request

geo_bp = Blueprint("geo", __name__, url_prefix="/api/geo")


def _nominatim_get(url: str):
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "KiranaSave-Hyperlocal/1.0 (contact@kiranasave.in)"},
    )
    with urllib.request.urlopen(req, timeout=6) as resp:
        return json.loads(resp.read().decode("utf-8"))


@geo_bp.get("/search")
def geocode_search():
    q = (request.args.get("q") or "").strip()
    if len(q) < 2:
        return jsonify({"results": []})

    params = urllib.parse.urlencode({
        "q": q,
        "format": "jsonv2",
        "addressdetails": 1,
        "limit": 5,
    })
    url = f"https://nominatim.openstreetmap.org/search?{params}"
    try:
        raw = _nominatim_get(url)
        results = [
            {
                "display_name": item.get("display_name"),
                "lat": float(item["lat"]),
                "lng": float(item["lon"]),
                "address": item.get("address", {}),
            }
            for item in raw
        ]
        return jsonify({"results": results})
    except Exception as exc:
        return jsonify({"results": [], "error": f"Geocoding unavailable: {exc}"}), 200


@geo_bp.get("/reverse")
def reverse_geocode():
    lat = request.args.get("lat", type=float)
    lng = request.args.get("lng", type=float)
    if lat is None or lng is None:
        return jsonify({"error": "lat and lng are required."}), 400

    params = urllib.parse.urlencode({
        "lat": lat,
        "lon": lng,
        "format": "jsonv2",
        "addressdetails": 1,
    })
    url = f"https://nominatim.openstreetmap.org/reverse?{params}"
    try:
        data = _nominatim_get(url)
        addr = data.get("address", {})
        short_label = (
            addr.get("suburb")
            or addr.get("neighbourhood")
            or addr.get("city_district")
            or addr.get("town")
            or addr.get("city")
            or data.get("display_name", "Current Location")
        )
        return jsonify({
            "label": short_label,
            "display_name": data.get("display_name"),
            "postcode": addr.get("postcode"),
        })
    except Exception:
        return jsonify({"label": f"{lat:.4f}, {lng:.4f}", "display_name": None})
