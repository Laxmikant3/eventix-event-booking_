"""Database access layer.

The app runs on SQLite locally and on PostgreSQL in production (Vercel +
Neon). Both drivers are wrapped behind a tiny connection object so the rest
of the codebase can keep using the familiar ``?`` placeholders and
``cursor``-style helpers.

Choosing a backend is automatic: if ``EVENTIX_DATABASE_URL``, ``DATABASE_URL``
or ``POSTGRES_URL`` is set to a Postgres URL the Postgres driver is used,
otherwise a local SQLite file is opened.
"""
from __future__ import annotations

import sqlite3
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Mapping, Sequence

from . import config
from .security import hash_password

Row = Mapping[str, Any]

SQLITE_SCHEMA = """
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
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users(lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_code_lower ON events(lower(code));
"""

POSTGRES_SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
    id              SERIAL PRIMARY KEY,
    code            TEXT NOT NULL,
    name            TEXT NOT NULL,
    venue           TEXT NOT NULL,
    category        TEXT NOT NULL,
    starts_at       TEXT NOT NULL,
    price           DOUBLE PRECISION NOT NULL CHECK (price >= 0),
    seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
    description     TEXT NOT NULL DEFAULT '',
    image_url       TEXT NOT NULL DEFAULT '',
    created_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_id     INTEGER NOT NULL REFERENCES events(id) ON DELETE RESTRICT,
    tickets      INTEGER NOT NULL CHECK (tickets > 0),
    total_price  DOUBLE PRECISION NOT NULL,
    status       TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    booked_at    TEXT NOT NULL,
    cancelled_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_starts_at ON events(starts_at);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users(lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_code_lower ON events(lower(code));
"""


@dataclass
class Result:
    """Minimal cursor replacement shared by SQLite and PostgreSQL."""

    _rows: list[Row]
    rowcount: int
    lastrowid: int | None

    def fetchone(self) -> Row | None:
        return self._rows[0] if self._rows else None

    def fetchall(self) -> list[Row]:
        return list(self._rows)

    def __iter__(self):
        return iter(self._rows)


def _qmark_to_format(sql: str) -> str:
    """Translate the ``?`` placeholders used everywhere into psycopg's ``%s``."""
    return sql.replace("?", "%s")


class Connection:
    """Thin adapter exposing the subset of the sqlite3 API this app uses."""

    def __init__(self, raw: Any, dialect: str):
        self._raw = raw
        self.dialect = dialect

    # -- statements -----------------------------------------------------
    def execute(self, sql: str, params: Sequence[Any] | Mapping[str, Any] = ()) -> Result:
        if self.dialect == "postgres":
            return self._execute_postgres(sql, params)
        cursor = self._raw.execute(sql, tuple(params) if not isinstance(params, Mapping) else params)
        rows = [dict(row) for row in cursor.fetchall()] if cursor.description else []
        return Result(rows, cursor.rowcount, cursor.lastrowid)

    def _execute_postgres(
        self, sql: str, params: Sequence[Any] | Mapping[str, Any]
    ) -> Result:
        statement = _qmark_to_format(sql)
        upper = statement.lstrip().upper()
        wants_id = upper.startswith("INSERT") and "RETURNING" not in upper
        if wants_id:
            statement = statement.rstrip().rstrip(";") + " RETURNING id"

        cursor = self._raw.cursor()
        cursor.execute(
            statement, params if isinstance(params, Mapping) else tuple(params)
        )
        rows = [dict(row) for row in cursor.fetchall()] if cursor.description else []
        lastrowid = rows[0]["id"] if wants_id and rows else None
        return Result([] if wants_id else rows, cursor.rowcount, lastrowid)

    def executescript(self, script: str) -> None:
        if self.dialect == "sqlite":
            self._raw.executescript(script)
            return
        cursor = self._raw.cursor()
        for statement in script.split(";"):
            statement = statement.strip()
            if statement:
                cursor.execute(statement)

    # -- transactions ---------------------------------------------------
    def commit(self) -> None:
        self._raw.commit()

    def rollback(self) -> None:
        self._raw.rollback()

    def close(self) -> None:
        self._raw.close()


def connect(path: Path | None = None) -> Connection:
    url = config.database_url()
    if url:
        import psycopg
        from psycopg.rows import dict_row

        raw = psycopg.connect(
            url,
            row_factory=dict_row,
            connect_timeout=10,
            application_name="eventix",
            # Neon's pooled endpoint runs PgBouncer in transaction mode, which
            # does not support server-side prepared statements.
            prepare_threshold=None,
        )
        return Connection(raw, "postgres")

    target = path or config.database_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    raw = sqlite3.connect(target, check_same_thread=False)
    raw.row_factory = sqlite3.Row
    raw.execute("PRAGMA foreign_keys = ON")
    return Connection(raw, "sqlite")


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def init_db(connection: Connection) -> None:
    schema = POSTGRES_SCHEMA if connection.dialect == "postgres" else SQLITE_SCHEMA
    connection.executescript(schema)
    _ensure_admin(connection)
    connection.commit()


def _ensure_admin(connection: Connection) -> None:
    existing = connection.execute(
        "SELECT id FROM users WHERE lower(email) = lower(?)", (config.admin_email(),)
    ).fetchone()
    if existing:
        return
    connection.execute(
        "INSERT INTO users (name, email, password_hash, role, created_at) "
        "VALUES (?, ?, ?, 'admin', ?) ON CONFLICT DO NOTHING",
        (
            "Eventix Admin",
            config.admin_email(),
            hash_password(config.admin_password()),
            utc_now_iso(),
        ),
    )
