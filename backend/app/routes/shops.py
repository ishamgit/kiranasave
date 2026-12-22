from datetime import date
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import Product, Shop
from ..utils.expiry import sweep_expired_products
from ..utils.geo import haversine_km, parse_geo_params

shops_bp = Blueprint("shops", __name__, url_prefix="/api/shops")


@shops_bp.get("")
def list_shops():
    sweep_expired_products()
    locality = (request.args.get("locality") or "").strip()
    pincode = (request.args.get("pincode") or "").strip()
    q = (request.args.get("q") or "").strip()
    lat, lng, radius_km = parse_geo_params(request.args)

    query = Shop.query.filter(Shop.verification_status == "verified")
    if locality and locality.lower() != "all":
        query = query.filter(Shop.locality.ilike(f"%{locality}%"))
    if pincode:
        query = query.filter(Shop.pincode == pincode)
    if q:
        pattern = f"%{q}%"
        query = query.filter(
            db.or_(
                Shop.name.ilike(pattern),
                Shop.locality.ilike(pattern),
                Shop.address.ilike(pattern),
            )
        )

    shops = query.order_by(Shop.name.asc()).all()
    results = []
    for s in shops:
        data = s.to_dict(include_stats=True)
        if lat is not None and lng is not None:
            if s.latitude is None or s.longitude is None:
                continue
            dist = haversine_km(lat, lng, s.latitude, s.longitude)
            if dist > radius_km:
                continue
            data["distance_km"] = dist
        results.append(data)

    if lat is not None and lng is not None:
        results.sort(key=lambda item: item.get("distance_km", 9999))

    return jsonify({"shops": results, "radius_km": radius_km if lat is not None else None})


@shops_bp.get("/<int:shop_id>")
def get_shop(shop_id: int):
    sweep_expired_products()
    lat, lng, _ = parse_geo_params(request.args)
    shop = Shop.query.get_or_404(shop_id)
    if shop.verification_status != "verified":
        return jsonify({"error": "Shop is not currently available."}), 404

    today = date.today()
    products = (
        Product.query.filter(
            Product.shop_id == shop.id,
            Product.is_available.is_(True),
            Product.stock_quantity > 0,
            Product.expiry_date >= today,
        )
        .order_by(Product.expiry_date.asc())
        .all()
    )

    shop_dict = shop.to_dict(include_stats=True)
    dist = None
    if lat is not None and lng is not None and shop.latitude is not None and shop.longitude is not None:
        dist = haversine_km(lat, lng, shop.latitude, shop.longitude)
        shop_dict["distance_km"] = dist

    product_dicts = []
    for p in products:
        pd = p.to_dict()
        if dist is not None:
            pd["distance_km"] = dist
        product_dicts.append(pd)

    return jsonify({
        "shop": shop_dict,
        "products": product_dicts,
    })
