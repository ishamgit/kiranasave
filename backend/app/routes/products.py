from datetime import date, timedelta
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import Product, Shop
from ..utils.expiry import sweep_expired_products
from ..utils.geo import haversine_km, parse_geo_params

products_bp = Blueprint("products", __name__, url_prefix="/api/products")


def _active_product_query():
    today = date.today()
    return (
        Product.query.join(Shop, Product.shop_id == Shop.id)
        .filter(
            Shop.verification_status == "verified",
            Product.is_available.is_(True),
            Product.stock_quantity > 0,
            Product.expiry_date >= today,
        )
    )


def _filter_and_serialize_by_geo(items, lat: float | None, lng: float | None, radius_km: float) -> list[dict]:
    serialized = []
    for item in items:
        data = item.to_dict()
        if lat is not None and lng is not None:
            shop = item.shop
            if not shop or shop.latitude is None or shop.longitude is None:
                continue
            dist = haversine_km(lat, lng, shop.latitude, shop.longitude)
            if dist > radius_km:
                continue
            data["distance_km"] = dist
        serialized.append(data)
    return serialized


@products_bp.get("")
def list_products():
    sweep_expired_products()

    q = (request.args.get("q") or "").strip()
    category = (request.args.get("category") or "").strip()
    locality = (request.args.get("locality") or "").strip()
    pincode = (request.args.get("pincode") or "").strip()
    shop_id = request.args.get("shop_id", type=int)
    listing_type = (request.args.get("listing_type") or "").strip()
    max_days = request.args.get("max_days", type=int)
    sort = (request.args.get("sort") or "discount").strip()
    lat, lng, radius_km = parse_geo_params(request.args)

    query = _active_product_query()

    if q:
        pattern = f"%{q}%"
        query = query.filter(
            db.or_(
                Product.name.ilike(pattern),
                Product.brand.ilike(pattern),
                Product.category.ilike(pattern),
                Shop.name.ilike(pattern),
            )
        )
    if category and category.lower() != "all":
        query = query.filter(Product.category == category)
    if locality and locality.lower() != "all":
        query = query.filter(Shop.locality.ilike(f"%{locality}%"))
    if pincode:
        query = query.filter(Shop.pincode == pincode)
    if shop_id:
        query = query.filter(Product.shop_id == shop_id)
    if listing_type and listing_type.lower() != "all":
        query = query.filter(Product.listing_type == listing_type)
    if max_days is not None and max_days >= 0:
        query = query.filter(Product.expiry_date <= date.today() + timedelta(days=max_days))

    items = query.all()
    results = _filter_and_serialize_by_geo(items, lat, lng, radius_km)

    if sort == "distance" and lat is not None and lng is not None:
        results.sort(key=lambda p: p.get("distance_km", 9999))
    elif sort == "price_asc":
        results.sort(key=lambda p: p["selling_price"])
    elif sort == "price_desc":
        results.sort(key=lambda p: p["selling_price"], reverse=True)
    elif sort == "expiry":
        results.sort(key=lambda p: p["expiry_date"])
    else:  # discount
        results.sort(key=lambda p: p["discount_percent"], reverse=True)

    return jsonify({
        "products": results,
        "total": len(results),
        "radius_km": radius_km if lat is not None else None,
    })


@products_bp.get("/categories")
def list_categories():
    sweep_expired_products()
    rows = (
        db.session.query(Product.category)
        .join(Shop, Product.shop_id == Shop.id)
        .filter(
            Shop.verification_status == "verified",
            Product.is_available.is_(True),
            Product.stock_quantity > 0,
            Product.expiry_date >= date.today(),
        )
        .distinct()
        .all()
    )
    categories = sorted({row[0] for row in rows if row[0]})
    return jsonify({"categories": categories})


@products_bp.get("/localities")
def list_localities():
    rows = (
        db.session.query(Shop.locality, Shop.pincode, Shop.latitude, Shop.longitude)
        .filter(Shop.verification_status == "verified")
        .distinct()
        .all()
    )
    seen = {}
    for loc, pin, lat, lng in rows:
        if loc and loc not in seen:
            seen[loc] = {"locality": loc, "pincode": pin, "latitude": lat, "longitude": lng}
    localities = sorted(seen.values(), key=lambda x: x["locality"])
    return jsonify({"localities": localities})


@products_bp.get("/compare")
def compare_prices():
    """Compare prices of matching products across nearby verified kirana stores (within radius if lat/lng provided)."""
    sweep_expired_products()
    q = (request.args.get("q") or "").strip()
    locality = (request.args.get("locality") or "").strip()
    lat, lng, radius_km = parse_geo_params(request.args)

    query = _active_product_query()
    if q:
        pattern = f"%{q}%"
        query = query.filter(
            db.or_(Product.name.ilike(pattern), Product.brand.ilike(pattern))
        )
    if locality and locality.lower() != "all":
        query = query.filter(Shop.locality.ilike(f"%{locality}%"))

    items = query.order_by(Product.selling_price.asc()).all()
    geo_filtered = _filter_and_serialize_by_geo(items, lat, lng, radius_km)

    grouped: dict[str, list[dict]] = {}
    for item in geo_filtered:
        key = f"{item['name'].strip().lower()} ({item['unit'].strip().lower()})"
        grouped.setdefault(key, []).append(item)

    comparisons = []
    for key, offers in grouped.items():
        if not q and len(offers) < 2:
            continue
        offers_sorted = sorted(offers, key=lambda p: p["selling_price"])
        best_price = offers_sorted[0]["selling_price"]
        highest_price = max(p["selling_price"] for p in offers_sorted)
        comparisons.append({
            "product_key": key,
            "product_name": offers_sorted[0]["name"],
            "unit": offers_sorted[0]["unit"],
            "category": offers_sorted[0]["category"],
            "mrp": offers_sorted[0]["mrp"],
            "best_price": round(best_price, 2),
            "price_spread": round(highest_price - best_price, 2),
            "offer_count": len(offers_sorted),
            "offers": offers_sorted,
        })

    comparisons.sort(key=lambda c: (-c["offer_count"], c["best_price"]))
    return jsonify({
        "comparisons": comparisons,
        "radius_km": radius_km if lat is not None else None,
    })


@products_bp.get("/<int:product_id>")
def get_product(product_id: int):
    sweep_expired_products()
    product = Product.query.get_or_404(product_id)
    if not product.shop or product.shop.verification_status != "verified":
        return jsonify({"error": "Product is not available."}), 404
    return jsonify({"product": product.to_dict()})
