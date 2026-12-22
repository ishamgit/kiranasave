from datetime import date, timedelta
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import Order, Product, Shop
from ..utils.auth_helpers import get_current_user, role_required
from ..utils.expiry import parse_expiry_date, sweep_expired_products
from ..utils.storage import save_product_image

shopkeeper_bp = Blueprint("shopkeeper", __name__, url_prefix="/api/shopkeeper")

VALID_TRANSITIONS = {
    "pending": {"confirmed", "ready_for_pickup", "cancelled"},
    "confirmed": {"ready_for_pickup", "collected", "cancelled"},
    "ready_for_pickup": {"collected", "cancelled"},
}


@shopkeeper_bp.get("/dashboard")
@role_required("shopkeeper")
def dashboard():
    sweep_expired_products()
    user = get_current_user()
    shop = user.shop
    if not shop:
        return jsonify({"shop": None, "stats": None})

    today = date.today()
    soon_cutoff = today + timedelta(days=7)
    products = Product.query.filter_by(shop_id=shop.id).all()
    orders = Order.query.filter_by(shop_id=shop.id).all()

    active_products = [p for p in products if p.is_available and p.stock_quantity > 0 and p.expiry_date >= today]
    expiring_soon = [p for p in active_products if p.expiry_date <= soon_cutoff]
    expired_or_oos = [p for p in products if not p.is_available or p.expiry_date < today or p.stock_quantity <= 0]
    pending_orders = [o for o in orders if o.status in {"pending", "confirmed", "ready_for_pickup"}]
    completed_orders = [o for o in orders if o.status == "collected"]

    return jsonify({
        "shop": shop.to_dict(include_stats=True),
        "stats": {
            "total_listings": len(products),
            "active_listings": len(active_products),
            "expiring_soon_count": len(expiring_soon),
            "unavailable_count": len(expired_or_oos),
            "active_orders_count": len(pending_orders),
            "collected_orders_count": len(completed_orders),
            "total_revenue": round(sum(o.total_amount for o in completed_orders), 2),
            "customer_savings_generated": round(sum(o.total_savings for o in orders if o.status != "cancelled"), 2),
        },
    })


@shopkeeper_bp.post("/shop")
@role_required("shopkeeper")
def register_shop():
    user = get_current_user()
    if user.shop:
        return jsonify({"error": "You already have a registered store."}), 409

    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    address = (data.get("address") or "").strip()
    locality = (data.get("locality") or "").strip()
    city = (data.get("city") or "Bengaluru").strip()
    pincode = (data.get("pincode") or "").strip()
    phone = (data.get("phone") or user.phone or "").strip()
    opening_hours = (data.get("opening_hours") or "8:00 AM - 9:30 PM").strip()
    description = (data.get("description") or "").strip() or None

    try:
        latitude = float(data["latitude"]) if data.get("latitude") not in (None, "") else None
        longitude = float(data["longitude"]) if data.get("longitude") not in (None, "") else None
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid store latitude or longitude."}), 400

    if not name or not address or not locality or not pincode or not phone:
        return jsonify({"error": "Store name, address, locality, pincode, and phone are required."}), 400
    if latitude is None or longitude is None:
        return jsonify({"error": "Store GPS coordinates (latitude and longitude) are required for 2 km radius discovery."}), 400

    shop = Shop(
        owner_id=user.id,
        name=name,
        description=description,
        address=address,
        locality=locality,
        city=city,
        pincode=pincode,
        latitude=latitude,
        longitude=longitude,
        phone=phone,
        opening_hours=opening_hours,
        verification_status="pending",
    )
    db.session.add(shop)
    db.session.commit()
    return jsonify({"shop": shop.to_dict()}), 201


@shopkeeper_bp.put("/shop")
@role_required("shopkeeper")
def update_shop():
    user = get_current_user()
    shop = user.shop
    if not shop:
        return jsonify({"error": "Register your store first."}), 404

    data = request.get_json(silent=True) or {}
    for field in ("name", "description", "address", "locality", "city", "pincode", "phone", "opening_hours"):
        if field in data:
            val = (data.get(field) or "").strip()
            if field in {"name", "address", "locality", "pincode", "phone"} and not val:
                return jsonify({"error": f"{field.capitalize()} cannot be empty."}), 400
            setattr(shop, field, val or None)

    for coord in ("latitude", "longitude"):
        if coord in data and data.get(coord) not in (None, ""):
            try:
                setattr(shop, coord, float(data[coord]))
            except (TypeError, ValueError):
                return jsonify({"error": f"Invalid {coord}."}), 400

    db.session.commit()
    return jsonify({"shop": shop.to_dict(include_stats=True)})


def _require_verified_shop():
    user = get_current_user()
    shop = user.shop if user else None
    if not shop:
        return None, (jsonify({"error": "Only registered shops can manage products. Please register your store first."}), 403)
    if shop.verification_status != "verified":
        return None, (jsonify({
            "error": f"Your store status is '{shop.verification_status}'. Only Admin-verified registered stores can add or update products."
        }), 403)
    return shop, None


@shopkeeper_bp.post("/upload-image")
@role_required("shopkeeper")
def upload_image():
    _, err = _require_verified_shop()
    if err:
        return err
    if "image" not in request.files:
        return jsonify({"error": "No image file field found."}), 400
    try:
        image_url = save_product_image(request.files["image"])
        return jsonify({"image_url": image_url}), 201
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"error": f"Image upload failed: {exc}"}), 500


@shopkeeper_bp.get("/products")
@role_required("shopkeeper")
def list_my_products():
    sweep_expired_products()
    user = get_current_user()
    if not user.shop:
        return jsonify({"products": []})

    products = (
        Product.query.filter_by(shop_id=user.shop.id)
        .order_by(Product.created_at.desc())
        .all()
    )
    return jsonify({"products": [p.to_dict() for p in products]})


@shopkeeper_bp.post("/products")
@role_required("shopkeeper")
def create_product():
    shop, err = _require_verified_shop()
    if err:
        return err

    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    category = (data.get("category") or "").strip()
    unit = (data.get("unit") or "1 pack").strip()
    brand = (data.get("brand") or "").strip() or None
    description = (data.get("description") or "").strip() or None
    listing_type = (data.get("listing_type") or "near_expiry").strip()
    image_url = (data.get("image_url") or "").strip() or None

    if not name or not category:
        return jsonify({"error": "Product name and category are required."}), 400
    if listing_type not in {"near_expiry", "surplus", "slow_moving"}:
        return jsonify({"error": "Invalid listing type."}), 400

    try:
        cost_price = float(data.get("cost_price"))
        mrp = float(data.get("mrp"))
        selling_price = float(data.get("selling_price"))
        stock_quantity = int(data.get("stock_quantity"))
        expiry_date = parse_expiry_date(str(data.get("expiry_date") or ""))
    except (TypeError, ValueError) as exc:
        return jsonify({"error": f"Invalid numeric or expiry date field: {exc}"}), 400

    if cost_price < 0 or mrp <= 0 or selling_price <= 0:
        return jsonify({"error": "Prices must be positive values."}), 400
    if selling_price > mrp:
        return jsonify({"error": "Selling price cannot exceed MRP on KiranaSave."}), 400
    if stock_quantity < 0:
        return jsonify({"error": "Stock quantity cannot be negative."}), 400

    product = Product(
        shop_id=shop.id,
        name=name,
        brand=brand,
        category=category,
        unit=unit,
        description=description,
        listing_type=listing_type,
        cost_price=cost_price,
        mrp=mrp,
        selling_price=selling_price,
        stock_quantity=stock_quantity,
        expiry_date=expiry_date,
        image_url=image_url,
    )
    product.sync_availability()
    db.session.add(product)
    db.session.commit()
    return jsonify({"product": product.to_dict()}), 201


@shopkeeper_bp.put("/products/<int:product_id>")
@role_required("shopkeeper")
def update_product(product_id: int):
    shop, err = _require_verified_shop()
    if err:
        return err

    product = Product.query.filter_by(id=product_id, shop_id=shop.id).first_or_404()
    data = request.get_json(silent=True) or {}

    for field in ("name", "brand", "category", "unit", "description", "image_url"):
        if field in data:
            val = (data.get(field) or "").strip()
            if field in {"name", "category", "unit"} and not val:
                return jsonify({"error": f"{field.capitalize()} cannot be empty."}), 400
            setattr(product, field, val or None)

    if "listing_type" in data:
        lt = (data.get("listing_type") or "").strip()
        if lt not in {"near_expiry", "surplus", "slow_moving"}:
            return jsonify({"error": "Invalid listing type."}), 400
        product.listing_type = lt

    try:
        if "cost_price" in data:
            product.cost_price = float(data["cost_price"])
        if "mrp" in data:
            product.mrp = float(data["mrp"])
        if "selling_price" in data:
            product.selling_price = float(data["selling_price"])
        if "stock_quantity" in data:
            product.stock_quantity = int(data["stock_quantity"])
        if "expiry_date" in data:
            product.expiry_date = parse_expiry_date(str(data["expiry_date"]))
    except (TypeError, ValueError) as exc:
        return jsonify({"error": f"Invalid field value: {exc}"}), 400

    if product.selling_price > product.mrp or product.selling_price <= 0 or product.mrp <= 0:
        return jsonify({"error": "Selling price must be positive and not exceed MRP."}), 400
    if product.stock_quantity < 0:
        return jsonify({"error": "Stock quantity cannot be negative."}), 400

    if "is_available" in data and product.unavailable_reason != "admin_hidden":
        desired = bool(data["is_available"])
        if desired:
            product.is_available = True
            product.unavailable_reason = None
        else:
            product.is_available = False
            product.unavailable_reason = "shopkeeper_paused"

    product.sync_availability()
    db.session.commit()
    return jsonify({"product": product.to_dict()})


@shopkeeper_bp.delete("/products/<int:product_id>")
@role_required("shopkeeper")
def delete_product(product_id: int):
    user = get_current_user()
    if not user.shop:
        return jsonify({"error": "Store not found."}), 404

    product = Product.query.filter_by(id=product_id, shop_id=user.shop.id).first_or_404()
    if product.order_items:
        # Preserve order history by marking unavailable instead of hard delete
        product.is_available = False
        product.stock_quantity = 0
        product.unavailable_reason = "shopkeeper_paused"
        db.session.commit()
        return jsonify({"message": "Product archived from storefront because it has past orders."})

    db.session.delete(product)
    db.session.commit()
    return jsonify({"message": "Product deleted."})


@shopkeeper_bp.get("/orders")
@role_required("shopkeeper")
def list_shop_orders():
    user = get_current_user()
    if not user.shop:
        return jsonify({"orders": []})

    orders = (
        Order.query.filter_by(shop_id=user.shop.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return jsonify({"orders": [o.to_dict() for o in orders]})


@shopkeeper_bp.patch("/orders/<int:order_id>/status")
@role_required("shopkeeper")
def update_order_status(order_id: int):
    user = get_current_user()
    if not user.shop:
        return jsonify({"error": "Store not found."}), 404

    order = Order.query.filter_by(id=order_id, shop_id=user.shop.id).first_or_404()
    data = request.get_json(silent=True) or {}
    new_status = (data.get("status") or "").strip()

    allowed = VALID_TRANSITIONS.get(order.status, set())
    if new_status not in allowed:
        return jsonify({
            "error": f"Cannot move order from '{order.status}' to '{new_status}'."
        }), 400

    if new_status == "cancelled":
        for item in order.items:
            product = Product.query.get(item.product_id)
            if product:
                product.stock_quantity += item.quantity
                product.sync_availability()

    order.status = new_status
    db.session.commit()
    return jsonify({"order": order.to_dict()})
