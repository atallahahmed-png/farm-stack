# Student Management Workshop

Full-stack student management application built with a **FastAPI** + **SQLite** backend and a **React** + **Vite** frontend.

## Project Structure

```text
workshop_dev/
├── fastapi_/                  # Python backend (FastAPI + SQLite)
│   ├── main.py                # API routes, CORS config, and auto DB initialization
│   ├── schemas.py             # Pydantic request schemas (StudentCreate)
│   ├── init_db.py             # Standalone script to create the students table
│   ├── requirements.txt       # Python dependencies (fastapi, uvicorn, pydantic)
│   └── students.db            # SQLite database file
└── first_test/
    └── vite-project/          # React + Vite frontend
        ├── index.html
        ├── package.json
        └── src/
            ├── App.jsx        # State management & FastAPI fetch calls
            ├── App.css        # Component, dialog, and motion styles
            ├── index.css      # Theme tokens (light/dark) and base styles
            └── components/
                └── appBox.jsx # Interactive form, search/sort, list, and delete modal
```

## Prerequisites

- **Python 3** (with `venv`)
- **Node.js & npm**

## Getting Started

Run the backend and frontend in two separate terminals.

### 1. Backend (`fastapi_/`)

```bash
cd fastapi_
python3 -m venv env
source env/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

- The API runs at `http://127.0.0.1:8000`.
- Interactive Swagger docs are available at `http://127.0.0.1:8000/docs`.
- `main.py` creates the `students` table in `students.db` automatically on startup. You can also initialize it manually with:

  ```bash
  python init_db.py
  ```

### 2. Frontend (`first_test/vite-project/`)

```bash
cd first_test/vite-project
npm install
npm run dev
```

- Open the local URL shown by Vite (by default `http://localhost:5173`).
- The frontend communicates with the backend at `http://127.0.0.1:8000`.

### Available Frontend Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Build production bundle into `dist/`
- `npm run lint` — Run ESLint across the project
- `npm run preview` — Preview the production build locally

## API Endpoints

| Method | Path | Request Body | Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/students` | — | List of `{ "id": number, "name": string }` ordered by `id` |
| `POST` | `/students` | `{ "name": string }` (min length 1) | `201 Created` with `{ "id": number, "name": string }` |
| `DELETE` | `/students/{student_id}` | — | Deleted `{ "id": number, "name": string }` or `{ "error": string }` |

## Features

- Add students with client-side & Pydantic validation
- Live search by student name or ID
- Sort students by newest, oldest, or name (`A–Z` / `Z–A`)
- Native `<dialog>` confirmation modal before deleting a student
- Automatic light and dark color schemes (`prefers-color-scheme`)
