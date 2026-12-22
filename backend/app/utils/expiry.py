from datetime import date
from ..extensions import db
from ..models import Product


def sweep_expired_products() -> int:
    """Mark all expired or zero-stock products as unavailable."""
    today = date.today()
    candidates = Product.query.filter(
        db.or_(
            db.and_(Product.expiry_date < today, Product.is_available.is_(True)),
            db.and_(Product.stock_quantity <= 0, Product.is_available.is_(True)),
        )
    ).all()

    updated_count = 0
    for product in candidates:
        if product.sync_availability():
            updated_count += 1

    if updated_count > 0:
        db.session.commit()
    return updated_count


def parse_expiry_date(value: str) -> date:
    """Parse YYYY-MM-DD expiry date string and validate it is not already expired."""
    parsed = date.fromisoformat(value.strip())
    if parsed < date.today():
        raise ValueError("Expiry date cannot be in the past.")
    return parsed
