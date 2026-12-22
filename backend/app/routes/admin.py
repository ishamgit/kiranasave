from datetime import date
from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import Complaint, Order, Product, Shop, User
from ..utils.auth_helpers import role_required
from ..utils.expiry import sweep_expired_products

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.get("/overview")
@role_required("admin")
def overview():
    sweep_expired_products()
    today = date.today()
    return jsonify({
        "users_total": User.query.count(),
        "customers_count": User.query.filter_by(role="customer").count(),
        "shopkeepers_count": User.query.filter_by(role="shopkeeper").count(),
        "shops_total": Shop.query.count(),
        "shops_pending": Shop.query.filter_by(verification_status="pending").count(),
        "shops_verified": Shop.query.filter_by(verification_status="verified").count(),
        "products_total": Product.query.count(),
        "products_active": Product.query.filter(
            Product.is_available.is_(True),
            Product.stock_quantity > 0,
            Product.expiry_date >= today,
        ).count(),
        "products_expired": Product.query.filter(Product.expiry_date < today).count(),
        "orders_total": Order.query.count(),
        "complaints_open": Complaint.query.filter(
            Complaint.status.in_(["open", "in_review"])
        ).count(),
    })


@admin_bp.get("/users")
@role_required("admin")
def list_users():
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({"users": [u.to_dict() for u in users]})


@admin_bp.patch("/users/<int:user_id>/toggle-active")
@role_required("admin")
def toggle_user_active(user_id: int):
    user = User.query.get_or_404(user_id)
    if user.role == "admin":
        return jsonify({"error": "Admin accounts cannot be deactivated here."}), 400
    user.is_active = not user.is_active
    db.session.commit()
    return jsonify({"user": user.to_dict()})


@admin_bp.get("/shops")
@role_required("admin")
def list_all_shops():
    shops = Shop.query.order_by(Shop.created_at.desc()).all()
    return jsonify({"shops": [s.to_dict(include_stats=True) for s in shops]})


@admin_bp.patch("/shops/<int:shop_id>/verify")
@role_required("admin")
def verify_shop(shop_id: int):
    shop = Shop.query.get_or_404(shop_id)
    data = request.get_json(silent=True) or {}
    status = (data.get("verification_status") or "").strip()
    admin_notes = (data.get("admin_notes") or "").strip() or None

    if status not in {"pending", "verified", "rejected", "suspended"}:
        return jsonify({"error": "Invalid verification status."}), 400

    shop.verification_status = status
    if admin_notes is not None:
        shop.admin_notes = admin_notes
    db.session.commit()
    return jsonify({"shop": shop.to_dict(include_stats=True)})


@admin_bp.get("/products")
@role_required("admin")
def list_all_products():
    sweep_expired_products()
    products = Product.query.order_by(Product.created_at.desc()).all()
    return jsonify({"products": [p.to_dict() for p in products]})


@admin_bp.patch("/products/<int:product_id>/toggle-visibility")
@role_required("admin")
def toggle_product_visibility(product_id: int):
    product = Product.query.get_or_404(product_id)
    if product.is_available:
        product.is_available = False
        product.unavailable_reason = "admin_hidden"
    else:
        product.is_available = True
        product.unavailable_reason = None
        product.sync_availability()
    db.session.commit()
    return jsonify({"product": product.to_dict()})


@admin_bp.post("/products/sweep-expired")
@role_required("admin")
def run_expiry_sweep():
    count = sweep_expired_products()
    return jsonify({"swept_count": count})


@admin_bp.get("/complaints")
@role_required("admin")
def list_all_complaints():
    complaints = Complaint.query.order_by(Complaint.created_at.desc()).all()
    return jsonify({"complaints": [c.to_dict() for c in complaints]})


@admin_bp.patch("/complaints/<int:complaint_id>")
@role_required("admin")
def resolve_complaint(complaint_id: int):
    complaint = Complaint.query.get_or_404(complaint_id)
    data = request.get_json(silent=True) or {}
    status = (data.get("status") or "").strip()
    admin_response = (data.get("admin_response") or "").strip() or None

    if status not in {"open", "in_review", "resolved", "dismissed"}:
        return jsonify({"error": "Invalid complaint status."}), 400

    complaint.status = status
    if admin_response is not None:
        complaint.admin_response = admin_response
    db.session.commit()
    return jsonify({"complaint": complaint.to_dict()})
