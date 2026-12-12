import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

_POSTGRES_SCHEMES = ("postgres://", "postgresql://")


def database_url() -> str | None:
    """Return a Postgres connection string when one is configured.

    Vercel's Neon integration injects ``DATABASE_URL`` automatically, so the
    app switches from SQLite to Postgres without any extra configuration.
    ``EVENTIX_DATABASE_URL`` lets local development point at Postgres too.
    """
    for key in ("EVENTIX_DATABASE_URL", "DATABASE_URL", "POSTGRES_URL"):
        value = os.environ.get(key)
        if value and value.strip().startswith(_POSTGRES_SCHEMES):
            return value.strip()
    return None


def database_path() -> Path:
    """Allow tests and deployments to point at a different SQLite file."""
    explicit = os.environ.get("EVENTIX_DB")
    if explicit:
        return Path(explicit)
    # Vercel Functions only allow writes under /tmp. This keeps a fallback
    # usable there, but production should set DATABASE_URL (see above).
    if os.environ.get("VERCEL"):
        return Path("/tmp/eventix.db")
    return BASE_DIR / "data" / "eventix.db"


def jwt_secret() -> str:
    return os.environ.get("EVENTIX_JWT_SECRET", "eventix-dev-secret-change-me")


def auto_seed() -> bool:
    """Seed the demo catalogue on startup when the database is empty.

    Disabled with ``EVENTIX_AUTO_SEED=0`` (the test suite does this).
    """
    return os.environ.get("EVENTIX_AUTO_SEED", "1").strip().lower() not in {"0", "false", "no"}


def admin_email() -> str:
    return os.environ.get("EVENTIX_ADMIN_EMAIL", "admin@eventix.dev")


def admin_password() -> str:
    return os.environ.get("EVENTIX_ADMIN_PASSWORD", "Admin@123")


def cors_origins() -> list[str]:
    """Comma-separated list of allowed browser origins."""
    raw = os.environ.get(
        "EVENTIX_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    )
    return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]


def cors_origin_regex() -> str | None:
    """Allow preview deployments such as https://<project>-git-main.vercel.app."""
    value = os.environ.get("EVENTIX_CORS_ORIGIN_REGEX", r"https://.*\.vercel\.app").strip()
    return value or None


JWT_ALGORITHM = "HS256"
TOKEN_TTL_HOURS = 24
