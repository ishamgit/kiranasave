import math


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Return great-circle distance in kilometers between two WGS84 coordinates."""
    radius_earth_km = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)

    a = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(radius_earth_km * c, 2)


def parse_geo_params(args) -> tuple[float | None, float | None, float]:
    """Parse optional lat, lng, and radius_km (default 2.0 km) from Flask request.args."""
    lat = args.get("lat", type=float)
    lng = args.get("lng", type=float)
    radius_km = args.get("radius_km", default=2.0, type=float)
    if radius_km is None or radius_km <= 0:
        radius_km = 2.0
    if lat is None or lng is None:
        return None, None, radius_km
    return lat, lng, radius_km
