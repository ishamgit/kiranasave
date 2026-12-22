import os
from flask import Flask, jsonify, send_from_directory
from dotenv import load_dotenv
from sqlalchemy import inspect, text
from .config import Config
from .extensions import cors, db, jwt
from .routes.admin import admin_bp
from .routes.auth import auth_bp
from .routes.complaints import complaints_bp
from .routes.geo import geo_bp
from .routes.orders import orders_bp
from .routes.products import products_bp
from .routes.shopkeeper import shopkeeper_bp
from .routes.shops import shops_bp
from .seed import seed_database
from .utils.expiry import sweep_expired_products


def create_app(config_class=Config, seed_data: bool = True) -> Flask:
    load_dotenv()
    app = Flask(__name__)
    app.config.from_object(config_class)

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})

    app.register_blueprint(auth_bp)
    app.register_blueprint(geo_bp)
    app.register_blueprint(products_bp)
    app.register_blueprint(shops_bp)
    app.register_blueprint(orders_bp)
    app.register_blueprint(complaints_bp)
    app.register_blueprint(shopkeeper_bp)
    app.register_blueprint(admin_bp)

    @app.get("/api/health")
    def health():
        swept = sweep_expired_products()
        return jsonify({
            "status": "ok",
            "service": "KiranaSave API",
            "database_dialect": db.engine.dialect.name,
            "expired_products_swept": swept,
        })

    @app.get("/uploads/<path:filename>")
    def serve_upload(filename: str):
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    with app.app_context():
        db.create_all()
        _ensure_shop_geo_columns()
        if seed_data and not app.config.get("TESTING"):
            seed_database()
            _backfill_seed_shop_coords()
            sweep_expired_products()

    return app


def _ensure_shop_geo_columns() -> None:
    inspector = inspect(db.engine)
    if "shops" not in inspector.get_table_names():
        return
    cols = {col["name"] for col in inspector.get_columns("shops")}
    with db.engine.begin() as conn:
        if "latitude" not in cols:
            conn.execute(text("ALTER TABLE shops ADD COLUMN latitude FLOAT"))
        if "longitude" not in cols:
            conn.execute(text("ALTER TABLE shops ADD COLUMN longitude FLOAT"))


def _backfill_seed_shop_coords() -> None:
    from .models import Shop

    coords_by_name = {
        "Sri Lakshmi Kirana & Provision Store": (12.9784, 77.6408),
        "Namma Fresh Mart & Kirana": (12.9352, 77.6245),
        "Patel General & Kirana Mart": (12.9250, 77.5938),
        "GreenBasket 12th Main Kirana": (12.9718, 77.6382),
    }
    changed = False
    for name, (lat, lng) in coords_by_name.items():
        shop = Shop.query.filter_by(name=name).first()
        if shop and (shop.latitude is None or shop.longitude is None):
            shop.latitude = lat
            shop.longitude = lng
            changed = True
    if changed:
        db.session.commit()
