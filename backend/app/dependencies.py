import sqlite3
from typing import Generator

from . import config, db


def get_db() -> Generator[sqlite3.Connection, None, None]:
    connection = db.connect()
    try:
        yield connection
    finally:
        connection.close()


def setup_database() -> None:
    connection = db.connect()
    try:
        db.init_db(connection)
    finally:
        connection.close()
