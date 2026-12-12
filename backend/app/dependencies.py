from typing import Generator

from . import db


def get_db() -> Generator[db.Connection, None, None]:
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
