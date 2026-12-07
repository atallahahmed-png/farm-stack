import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).with_name("students.db")
conn = sqlite3.connect(DB_PATH)

try:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS students (
            id   INTEGER PRIMARY KEY,
            name TEXT NOT NULL
        );
        """
    )
    conn.commit()
finally:
    conn.close()
