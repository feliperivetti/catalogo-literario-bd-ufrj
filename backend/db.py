import os
from contextlib import contextmanager
from pathlib import Path
import mysql.connector
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")


def config(database=True):
    result = dict(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        charset="utf8mb4",
        connection_timeout=5,
    )
    if database:
        result["database"] = os.getenv("DB_NAME", "livraria")
    return result


@contextmanager
def connection():
    conn = mysql.connector.connect(**config())
    try:
        yield conn
    finally:
        conn.close()


def query(sql, params=()):
    with connection() as conn:
        cursor = conn.cursor(dictionary=True)
        try:
            cursor.execute(sql, params)
            return cursor.fetchall()
        finally:
            cursor.close()


def saved(name, params=()):
    # Nomes definidos pelo servidor; o cliente nunca escolhe um arquivo SQL.
    return query((ROOT / "consultas" / name).read_text(encoding="utf-8"), params)
