import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def database_path() -> Path:
    """Allow tests and deployments to point at a different SQLite file."""
    return Path(os.environ.get("EVENTIX_DB", BASE_DIR / "data" / "eventix.db"))


def jwt_secret() -> str:
    return os.environ.get("EVENTIX_JWT_SECRET", "eventix-dev-secret-change-me")


def admin_email() -> str:
    return os.environ.get("EVENTIX_ADMIN_EMAIL", "admin@eventix.dev")


def admin_password() -> str:
    return os.environ.get("EVENTIX_ADMIN_PASSWORD", "Admin@123")


JWT_ALGORITHM = "HS256"
TOKEN_TTL_HOURS = 24
