import sqlite3
from pathlib import Path

from . import config
from .security import hash_password

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    code            TEXT NOT NULL UNIQUE COLLATE NOCASE,
    name            TEXT NOT NULL,
    venue           TEXT NOT NULL,
    category        TEXT NOT NULL,
    starts_at       TEXT NOT NULL,
    price           REAL NOT NULL CHECK (price >= 0),
    seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
    description     TEXT NOT NULL DEFAULT '',
    image_url       TEXT NOT NULL DEFAULT '',
    created_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id     INTEGER NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
    tickets      INTEGER NOT NULL CHECK (tickets > 0),
    total_price  REAL NOT NULL,
    status       TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    booked_at    TEXT NOT NULL,
    cancelled_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
"""


def connect(path: Path | None = None) -> sqlite3.Connection:
    target = path or config.database_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(target, check_same_thread=False)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def utc_now_iso() -> str:
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def init_db(connection: sqlite3.Connection) -> None:
    connection.executescript(SCHEMA)
    _ensure_admin(connection)
    connection.commit()


def _ensure_admin(connection: sqlite3.Connection) -> None:
    existing = connection.execute(
        "SELECT id FROM users WHERE email = ?", (config.admin_email(),)
    ).fetchone()
    if existing:
        return
    connection.execute(
        "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, 'admin', ?)",
        (
            "Eventix Admin",
            config.admin_email(),
            hash_password(config.admin_password()),
            utc_now_iso(),
        ),
    )
