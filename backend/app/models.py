from datetime import date, datetime, timezone
from werkzeug.security import check_password_hash, generate_password_hash
from .extensions import db


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(20), nullable=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="customer", index=True)  # customer | shopkeeper | admin
    locality = db.Column(db.String(120), nullable=True, index=True)
    pincode = db.Column(db.String(12), nullable=True, index=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    shop = db.relationship("Shop", back_populates="owner", uselist=False, cascade="all, delete-orphan")
    orders = db.relationship("Order", back_populates="customer", foreign_keys="Order.customer_id")
    complaints = db.relationship("Complaint", back_populates="user", foreign_keys="Complaint.user_id")

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "phone": self.phone,
            "role": self.role,
            "locality": self.locality,
            "pincode": self.pincode,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Shop(db.Model):
    __tablename__ = "shops"

    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    name = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    address = db.Column(db.String(255), nullable=False)
    locality = db.Column(db.String(120), nullable=False, index=True)
    city = db.Column(db.String(100), nullable=False, default="Bengaluru")
    pincode = db.Column(db.String(12), nullable=False, index=True)
    latitude = db.Column(db.Float, nullable=True, index=True)
    longitude = db.Column(db.Float, nullable=True, index=True)
    phone = db.Column(db.String(20), nullable=False)
    opening_hours = db.Column(db.String(100), nullable=False, default="8:00 AM - 9:30 PM")
    verification_status = db.Column(
        db.String(20), nullable=False, default="pending", index=True
    )  # pending | verified | rejected | suspended
    admin_notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    owner = db.relationship("User", back_populates="shop")
    products = db.relationship("Product", back_populates="shop", cascade="all, delete-orphan")
    orders = db.relationship("Order", back_populates="shop")
    complaints = db.relationship("Complaint", back_populates="shop")

    def to_dict(self, include_stats: bool = False) -> dict:
        data = {
            "id": self.id,
            "owner_id": self.owner_id,
            "owner_name": self.owner.name if self.owner else None,
            "name": self.name,
            "description": self.description,
            "address": self.address,
            "locality": self.locality,
            "city": self.city,
            "pincode": self.pincode,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "phone": self.phone,
            "opening_hours": self.opening_hours,
            "verification_status": self.verification_status,
            "admin_notes": self.admin_notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_stats:
            active_products = [p for p in self.products if p.is_available and p.stock_quantity > 0]
            data["active_product_count"] = len(active_products)
        return data


class Product(db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    shop_id = db.Column(db.Integer, db.ForeignKey("shops.id"), nullable=False, index=True)
    name = db.Column(db.String(160), nullable=False, index=True)
    brand = db.Column(db.String(100), nullable=True)
    category = db.Column(db.String(80), nullable=False, index=True)
    unit = db.Column(db.String(40), nullable=False, default="1 pack")
    description = db.Column(db.Text, nullable=True)
    listing_type = db.Column(
        db.String(30), nullable=False, default="near_expiry"
    )  # near_expiry | surplus | slow_moving
    cost_price = db.Column(db.Float, nullable=False)
    mrp = db.Column(db.Float, nullable=False)
    selling_price = db.Column(db.Float, nullable=False)
    stock_quantity = db.Column(db.Integer, nullable=False, default=1)
    expiry_date = db.Column(db.Date, nullable=False, index=True)
    image_url = db.Column(db.String(500), nullable=True)
    is_available = db.Column(db.Boolean, nullable=False, default=True, index=True)
    unavailable_reason = db.Column(db.String(60), nullable=True)  # expired | out_of_stock | admin_hidden | shopkeeper_paused
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    shop = db.relationship("Shop", back_populates="products")
    order_items = db.relationship("OrderItem", back_populates="product")

    @property
    def days_to_expiry(self) -> int:
        return (self.expiry_date - date.today()).days

    @property
    def discount_percent(self) -> int:
        if self.mrp and self.mrp > 0 and self.selling_price < self.mrp:
            return round(((self.mrp - self.selling_price) / self.mrp) * 100)
        return 0

    def sync_availability(self) -> bool:
        """Enforce expiry-date and stock validation automatically."""
        changed = False
        today = date.today()
        if self.expiry_date < today:
            if self.is_available or self.unavailable_reason != "expired":
                self.is_available = False
                self.unavailable_reason = "expired"
                changed = True
        elif self.stock_quantity <= 0:
            if self.is_available or self.unavailable_reason != "out_of_stock":
                self.is_available = False
                self.unavailable_reason = "out_of_stock"
                changed = True
        elif self.unavailable_reason == "out_of_stock" and self.stock_quantity > 0:
            self.is_available = True
            self.unavailable_reason = None
            changed = True
        return changed

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "shop_id": self.shop_id,
            "shop_name": self.shop.name if self.shop else None,
            "shop_locality": self.shop.locality if self.shop else None,
            "shop_pincode": self.shop.pincode if self.shop else None,
            "shop_address": self.shop.address if self.shop else None,
            "shop_latitude": self.shop.latitude if self.shop else None,
            "shop_longitude": self.shop.longitude if self.shop else None,
            "shop_opening_hours": self.shop.opening_hours if self.shop else None,
            "shop_verified": (
                self.shop.verification_status == "verified" if self.shop else False
            ),
            "name": self.name,
            "brand": self.brand,
            "category": self.category,
            "unit": self.unit,
            "description": self.description,
            "listing_type": self.listing_type,
            "cost_price": round(self.cost_price, 2),
            "mrp": round(self.mrp, 2),
            "selling_price": round(self.selling_price, 2),
            "discount_percent": self.discount_percent,
            "stock_quantity": self.stock_quantity,
            "expiry_date": self.expiry_date.isoformat(),
            "days_to_expiry": self.days_to_expiry,
            "image_url": self.image_url,
            "is_available": self.is_available,
            "unavailable_reason": self.unavailable_reason,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Order(db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    order_code = db.Column(db.String(24), unique=True, nullable=False, index=True)
    pickup_code = db.Column(db.String(10), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    shop_id = db.Column(db.Integer, db.ForeignKey("shops.id"), nullable=False, index=True)
    status = db.Column(
        db.String(30), nullable=False, default="pending", index=True
    )  # pending | confirmed | ready_for_pickup | collected | cancelled
    payment_method = db.Column(db.String(40), nullable=False, default="pay_at_store")
    total_amount = db.Column(db.Float, nullable=False, default=0.0)
    total_savings = db.Column(db.Float, nullable=False, default=0.0)
    pickup_slot = db.Column(db.String(80), nullable=False, default="Today, 5:00 PM - 8:00 PM")
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    customer = db.relationship("User", back_populates="orders", foreign_keys=[customer_id])
    shop = db.relationship("Shop", back_populates="orders")
    items = db.relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "order_code": self.order_code,
            "pickup_code": self.pickup_code,
            "customer_id": self.customer_id,
            "customer_name": self.customer.name if self.customer else None,
            "customer_phone": self.customer.phone if self.customer else None,
            "shop_id": self.shop_id,
            "shop_name": self.shop.name if self.shop else None,
            "shop_address": self.shop.address if self.shop else None,
            "shop_locality": self.shop.locality if self.shop else None,
            "shop_phone": self.shop.phone if self.shop else None,
            "status": self.status,
            "payment_method": self.payment_method,
            "total_amount": round(self.total_amount, 2),
            "total_savings": round(self.total_savings, 2),
            "pickup_slot": self.pickup_slot,
            "notes": self.notes,
            "items": [item.to_dict() for item in self.items],
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class OrderItem(db.Model):
    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id"), nullable=False, index=True)
    product_id = db.Column(db.Integer, db.ForeignKey("products.id"), nullable=False)
    product_name = db.Column(db.String(160), nullable=False)
    unit = db.Column(db.String(40), nullable=False)
    quantity = db.Column(db.Integer, nullable=False)
    unit_price = db.Column(db.Float, nullable=False)
    mrp = db.Column(db.Float, nullable=False)
    expiry_date = db.Column(db.Date, nullable=False)

    order = db.relationship("Order", back_populates="items")
    product = db.relationship("Product", back_populates="order_items")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "product_id": self.product_id,
            "product_name": self.product_name,
            "unit": self.unit,
            "quantity": self.quantity,
            "unit_price": round(self.unit_price, 2),
            "mrp": round(self.mrp, 2),
            "line_total": round(self.unit_price * self.quantity, 2),
            "expiry_date": self.expiry_date.isoformat(),
        }


class Complaint(db.Model):
    __tablename__ = "complaints"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    shop_id = db.Column(db.Integer, db.ForeignKey("shops.id"), nullable=True)
    order_id = db.Column(db.Integer, db.ForeignKey("orders.id"), nullable=True)
    subject = db.Column(db.String(180), nullable=False)
    description = db.Column(db.Text, nullable=False)
    status = db.Column(
        db.String(25), nullable=False, default="open", index=True
    )  # open | in_review | resolved | dismissed
    admin_response = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    user = db.relationship("User", back_populates="complaints", foreign_keys=[user_id])
    shop = db.relationship("Shop", back_populates="complaints")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "user_name": self.user.name if self.user else None,
            "user_email": self.user.email if self.user else None,
            "shop_id": self.shop_id,
            "shop_name": self.shop.name if self.shop else None,
            "order_id": self.order_id,
            "subject": self.subject,
            "description": self.description,
            "status": self.status,
            "admin_response": self.admin_response,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
