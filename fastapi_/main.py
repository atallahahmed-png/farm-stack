from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from schemas import StudentCreate
import sqlite3
from contextlib import closing
from pathlib import Path

app = FastAPI()

# Allow the Vite frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = Path(__file__).with_name("students.db")


def _init_db():
    """Create the students table if it doesn't exist yet."""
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


# Ensure the table exists before the first request
_init_db()


@app.get("/students")
def list_students():
    with closing(sqlite3.connect(DB_PATH)) as db:
        db.row_factory = sqlite3.Row
        rows = db.execute(
            "SELECT id, name FROM students ORDER BY id"
        ).fetchall()
        return [dict(row) for row in rows]


@app.post("/students", status_code=201)
async def create_students(student: StudentCreate):
    with closing(sqlite3.connect(DB_PATH)) as db:
        result = db.execute(
            "INSERT INTO students (name) VALUES (?)", (student.name,)
        )
        db.commit()
        return {"id": result.lastrowid, "name": student.name}


@app.delete("/students/{student_id}")
async def delete_student(student_id: int):
    with closing(sqlite3.connect(DB_PATH)) as db:
        db.row_factory = sqlite3.Row
        student = db.execute(
            "SELECT id, name FROM students WHERE id = ?", (student_id,)
        ).fetchone()
        if not student:
            return {"error": f"Student with id {student_id} not found"}
        db.execute("DELETE FROM students WHERE id = ?", (student_id,))
        db.commit()
        return {"id": student["id"], "name": student["name"]}
