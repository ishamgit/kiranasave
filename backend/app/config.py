import os
from datetime import timedelta
from urllib.parse import quote_plus


def _build_database_uri() -> str:
    explicit_url = os.getenv("DATABASE_URL", "").strip()
    if explicit_url:
        # Render / Heroku sometimes provide mysql://; SQLAlchemy needs mysql+pymysql://
        if explicit_url.startswith("mysql://"):
            return explicit_url.replace("mysql://", "mysql+pymysql://", 1)
        return explicit_url

    mysql_host = os.getenv("MYSQL_HOST", "").strip()
    mysql_user = os.getenv("MYSQL_USER", "").strip()
    mysql_db = os.getenv("MYSQL_DATABASE", "").strip()
    use_sqlite = os.getenv("USE_SQLITE_FALLBACK", "true").lower() == "true"

    if mysql_host and mysql_user and mysql_db and not use_sqlite:
        mysql_port = os.getenv("MYSQL_PORT", "3306").strip()
        mysql_password = quote_plus(os.getenv("MYSQL_PASSWORD", ""))
        return f"mysql+pymysql://{mysql_user}:{mysql_password}@{mysql_host}:{mysql_port}/{mysql_db}?charset=utf8mb4"

    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    instance_dir = os.path.join(base_dir, "instance")
    os.makedirs(instance_dir, exist_ok=True)
    sqlite_path = os.path.join(instance_dir, "kiranasave.db")
    return f"sqlite:///{sqlite_path}"


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "kiranasave-dev-secret-key")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "kiranasave-dev-jwt-secret")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)

    SQLALCHEMY_DATABASE_URI = _build_database_uri()
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    MAX_CONTENT_LENGTH = 5 * 1024 * 1024  # 5 MB image uploads
    UPLOAD_FOLDER = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "uploads")
    )
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://stores.localhost:5173,http://admin.localhost:5173",
        ).split(",")
        if origin.strip()
    ]


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    SQLALCHEMY_ENGINE_OPTIONS = {}
