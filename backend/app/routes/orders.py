import random
import string
from datetime import date
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import Order, OrderItem, Product
from ..utils.auth_helpers import get_current_user, role_required
from ..utils.expiry import sweep_expired_products
from ..utils.geo import haversine_km

orders_bp = Blueprint("orders", __name__, url_prefix="/api/orders")


def _generate_order_code() -> str:
    suffix = "".join(random.choices(string.digits, k=5))
    return f"KS-{suffix}"


def _generate_pickup_code() -> str:
    return "".join(random.choices(string.digits, k=6))


@orders_bp.post("")
@role_required("customer")
def place_order():
    """Place direct in-store pickup order(s). Supports multi-shop cart by grouping items per shop."""
    sweep_expired_products()
    user = get_current_user()
    data = request.get_json(silent=True) or {}
    items_payload = data.get("items") or []
    pickup_slot = (data.get("pickup_slot") or "Today, 5:00 PM - 8:00 PM").strip()
    payment_method = (data.get("payment_method") or "pay_at_store").strip()
    notes = (data.get("notes") or "").strip() or None
    customer_lat = data.get("customer_lat")
    customer_lng = data.get("customer_lng")
    max_radius_km = float(data.get("max_radius_km") or 2.0)

    if payment_method not in {"pay_at_store", "upi_at_store"}:
        return jsonify({"error": "Only pay-at-store options are supported in this release."}), 400
    if not isinstance(items_payload, list) or not items_payload:
        return jsonify({"error": "Your cart is empty."}), 400

    # Group cart lines by shop_id
    shop_buckets: dict[int, list[tuple[Product, int]]] = {}
    today = date.today()

    for entry in items_payload:
        product_id = entry.get("product_id")
        quantity = int(entry.get("quantity") or 0)
        if not product_id or quantity <= 0:
            return jsonify({"error": "Invalid product or quantity in cart."}), 400

        product = Product.query.get(product_id)
        if not product or not product.shop:
            return jsonify({"error": f"Product #{product_id} not found."}), 404
        if product.shop.verification_status != "verified":
            return jsonify({"error": f"{product.name} is from an unverified store."}), 400
        if customer_lat is not None and customer_lng is not None:
            if product.shop.latitude is None or product.shop.longitude is None:
                return jsonify({"error": f"{product.shop.name} does not have GPS coordinates configured."}), 400
            dist_km = haversine_km(
                float(customer_lat),
                float(customer_lng),
                product.shop.latitude,
                product.shop.longitude,
            )
            if dist_km > max_radius_km:
                return jsonify({
                    "error": f"{product.shop.name} is {dist_km} km away, outside the {max_radius_km} km pickup radius."
                }), 400
        if product.expiry_date < today or not product.is_available:
            product.sync_availability()
            db.session.commit()
            return jsonify({"error": f"{product.name} has expired or is no longer available."}), 400
        if product.stock_quantity < quantity:
            return jsonify({
                "error": f"Only {product.stock_quantity} left for {product.name}."
            }), 400

        shop_buckets.setdefault(product.shop_id, []).append((product, quantity))

    created_orders = []
    for shop_id, bucket in shop_buckets.items():
        total_amount = 0.0
        total_savings = 0.0

        order = Order(
            order_code=_generate_order_code(),
            pickup_code=_generate_pickup_code(),
            customer_id=user.id,
            shop_id=shop_id,
            status="pending",
            payment_method=payment_method,
            pickup_slot=pickup_slot,
            notes=notes,
        )
        db.session.add(order)
        db.session.flush()

        for product, qty in bucket:
            product.stock_quantity -= qty
            product.sync_availability()

            line_total = product.selling_price * qty
            line_savings = max(0.0, (product.mrp - product.selling_price) * qty)
            total_amount += line_total
            total_savings += line_savings

            order_item = OrderItem(
                order_id=order.id,
                product_id=product.id,
                product_name=product.name,
                unit=product.unit,
                quantity=qty,
                unit_price=product.selling_price,
                mrp=product.mrp,
                expiry_date=product.expiry_date,
            )
            db.session.add(order_item)

        order.total_amount = total_amount
        order.total_savings = total_savings
        created_orders.append(order)

    db.session.commit()
    return jsonify({
        "message": "Pickup order(s) placed successfully.",
        "orders": [o.to_dict() for o in created_orders],
    }), 201


@orders_bp.get("/my")
@role_required("customer")
def my_orders():
    user = get_current_user()
    orders = (
        Order.query.filter_by(customer_id=user.id)
        .order_by(Order.created_at.desc())
        .all()
    )
    return jsonify({"orders": [o.to_dict() for o in orders]})


@orders_bp.patch("/<int:order_id>/cancel")
@role_required("customer", "admin")
def cancel_my_order(order_id: int):
    user = get_current_user()
    order = Order.query.get_or_404(order_id)
    if user.role != "admin" and order.customer_id != user.id:
        return jsonify({"error": "Access denied."}), 403
    if order.status not in {"pending", "confirmed"}:
        return jsonify({"error": "Order cannot be cancelled at this stage."}), 400

    for item in order.items:
        product = Product.query.get(item.product_id)
        if product:
            product.stock_quantity += item.quantity
            product.sync_availability()

    order.status = "cancelled"
    db.session.commit()
    return jsonify({"order": order.to_dict()})
