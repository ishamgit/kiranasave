from flask import Blueprint, jsonify, request
from ..extensions import db
from ..models import Complaint, Order, Shop
from ..utils.auth_helpers import get_current_user, role_required

complaints_bp = Blueprint("complaints", __name__, url_prefix="/api/complaints")


@complaints_bp.post("")
@role_required("customer", "shopkeeper")
def create_complaint():
    user = get_current_user()
    data = request.get_json(silent=True) or {}
    subject = (data.get("subject") or "").strip()
    description = (data.get("description") or "").strip()
    shop_id = data.get("shop_id")
    order_id = data.get("order_id")

    if not subject or not description:
        return jsonify({"error": "Subject and description are required."}), 400

    if shop_id:
        if not Shop.query.get(shop_id):
            return jsonify({"error": "Referenced shop not found."}), 404
    if order_id:
        order = Order.query.get(order_id)
        if not order:
            return jsonify({"error": "Referenced order not found."}), 404
        if not shop_id:
            shop_id = order.shop_id

    complaint = Complaint(
        user_id=user.id,
        shop_id=shop_id,
        order_id=order_id,
        subject=subject,
        description=description,
        status="open",
    )
    db.session.add(complaint)
    db.session.commit()
    return jsonify({"complaint": complaint.to_dict()}), 201


@complaints_bp.get("/my")
@role_required("customer", "shopkeeper", "admin")
def my_complaints():
    user = get_current_user()
    complaints = (
        Complaint.query.filter_by(user_id=user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )
    return jsonify({"complaints": [c.to_dict() for c in complaints]})
