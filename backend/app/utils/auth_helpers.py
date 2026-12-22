from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt, get_jwt_identity, verify_jwt_in_request
from ..models import User


def role_required(*allowed_roles):
    """Decorator enforcing JWT authentication, active account, and role integrity."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user_id = int(get_jwt_identity())
            claims = get_jwt()
            user = User.query.get(user_id)
            if not user or not user.is_active:
                return jsonify({"error": "Account is inactive or not found."}), 401
            token_role = claims.get("role")
            if token_role and token_role != user.role:
                return jsonify({"error": "Token role mismatch."}), 403
            if allowed_roles and user.role not in allowed_roles:
                return jsonify({"error": "Access denied for your role."}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator


def get_current_user() -> User | None:
    identity = get_jwt_identity()
    if identity is None:
        return None
    return User.query.get(int(identity))
