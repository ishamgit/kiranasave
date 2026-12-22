from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, jwt_required
from ..extensions import db
from ..models import Shop, User
from ..utils.auth_helpers import get_current_user

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


PORTAL_ROLE_MAP = {
    "customer": "customer",
    "store": "shopkeeper",
    "admin": "admin",
}


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    portal = (data.get("portal") or "").strip().lower()
    role = (data.get("role") or (PORTAL_ROLE_MAP.get(portal) if portal else "customer")).strip().lower()
    phone = (data.get("phone") or "").strip()
    locality = (data.get("locality") or "").strip()
    pincode = (data.get("pincode") or "").strip()

    if portal == "admin":
        return jsonify({"error": "Admin accounts cannot self-register."}), 403
    if portal in PORTAL_ROLE_MAP and PORTAL_ROLE_MAP[portal] != role:
        return jsonify({"error": f"Only {PORTAL_ROLE_MAP[portal]} accounts can register on this domain."}), 403
    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400
    if role not in {"customer", "shopkeeper"}:
        return jsonify({"error": "Registration is allowed for customer or shopkeeper roles only."}), 400
    if role == "shopkeeper" and not isinstance(data.get("shop"), dict):
        return jsonify({"error": "Shopkeepers must provide store details to register a shop."}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(
        name=name,
        email=email,
        phone=phone,
        role=role,
        locality=locality or None,
        pincode=pincode or None,
    )
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    shop_data = data.get("shop")
    if role == "shopkeeper" and isinstance(shop_data, dict):
        shop_name = (shop_data.get("name") or "").strip()
        address = (shop_data.get("address") or "").strip()
        shop_locality = (shop_data.get("locality") or locality or "").strip()
        shop_pincode = (shop_data.get("pincode") or pincode or "").strip()
        shop_phone = (shop_data.get("phone") or phone or "").strip()
        try:
            shop_lat = (
                float(shop_data["latitude"])
                if shop_data.get("latitude") not in (None, "")
                else None
            )
            shop_lng = (
                float(shop_data["longitude"])
                if shop_data.get("longitude") not in (None, "")
                else None
            )
        except (TypeError, ValueError):
            db.session.rollback()
            return jsonify({"error": "Invalid store latitude or longitude."}), 400

        if not shop_name or not address or not shop_locality or not shop_pincode or not shop_phone:
            db.session.rollback()
            return jsonify({"error": "Complete store details (name, address, locality, pincode, phone) are required."}), 400
        if shop_lat is None or shop_lng is None:
            db.session.rollback()
            return jsonify({"error": "Store GPS coordinates (latitude and longitude) are required so nearby customers within 2 km can find your store."}), 400
        shop = Shop(
            owner_id=user.id,
            name=shop_name,
            description=(shop_data.get("description") or "").strip() or None,
            address=address,
            locality=shop_locality,
            city=(shop_data.get("city") or "Bengaluru").strip(),
            pincode=shop_pincode,
            latitude=shop_lat,
            longitude=shop_lng,
            phone=shop_phone,
            opening_hours=(shop_data.get("opening_hours") or "8:00 AM - 9:30 PM").strip(),
            verification_status="pending",
        )
        db.session.add(shop)

    db.session.commit()
    token = create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role, "portal": portal or ("store" if user.role == "shopkeeper" else user.role)},
    )
    return jsonify({
        "access_token": token,
        "user": user.to_dict(),
        "shop": user.shop.to_dict() if user.shop else None,
    }), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    portal = (data.get("portal") or "").strip().lower()

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401
    if not user.is_active:
        return jsonify({"error": "Your account has been deactivated. Please contact Admin."}), 403
    if portal in PORTAL_ROLE_MAP and user.role != PORTAL_ROLE_MAP[portal]:
        return jsonify({
            "error": f"This domain is reserved for {portal} accounts. Please sign in on your designated portal domain."
        }), 403

    token = create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role, "portal": portal or ("store" if user.role == "shopkeeper" else user.role)},
    )
    return jsonify({
        "access_token": token,
        "user": user.to_dict(),
        "shop": user.shop.to_dict() if user.shop else None,
    })


@auth_bp.get("/me")
@jwt_required()
def get_profile():
    user = get_current_user()
    if not user:
        return jsonify({"error": "User not found."}), 404
    return jsonify({
        "user": user.to_dict(),
        "shop": user.shop.to_dict() if user.shop else None,
    })


@auth_bp.put("/me")
@jwt_required()
def update_profile():
    user = get_current_user()
    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}
    for field in ("name", "phone", "locality", "pincode"):
        if field in data:
            val = (data.get(field) or "").strip()
            if field == "name" and not val:
                return jsonify({"error": "Name cannot be empty."}), 400
            setattr(user, field, val or None)

    db.session.commit()
    return jsonify({"user": user.to_dict()})
