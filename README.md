# Task Manager — Full-Stack Technical Assignment

A responsive task management application built with **React + Vite**, **Node.js + Express**, and **SQLite**. Tasks persist in a local database and remain available after the server restarts.

## Features

- Create, view, edit, and delete tasks
- Required title, description, status, priority, and due date
- Status and priority filters
- Search by task title (case-insensitive)
- Sort by due date, priority, or newest
- Delete confirmation
- Input validation on both client and server
- Clear loading, success, empty, and error states
- Responsive layout for desktop and mobile
- SQLite database initialized automatically with sample tasks
- API tests using Node's built-in test runner

## Technology

- Frontend: React 18, Vite, plain CSS
- Backend: Node.js, Express
- Database: SQLite (`better-sqlite3`)
- Tests: `node:test` + `supertest`

## Prerequisites

- Node.js 20.11+ (LTS recommended)
- npm 10+
- Git (only needed to publish the repository)

Check versions:

```bash
node --version
npm --version
```

## Setup

1. Extract the project ZIP or clone your Git repository.
2. Open a terminal in the project root (`task-manager-assignment`).
3. Install dependencies:

```bash
npm run install:all
```

4. Create the server environment file:

**Windows PowerShell**
```powershell
Copy-Item server/.env.example server/.env
```

**macOS / Linux**
```bash
cp server/.env.example server/.env
```

5. Start both frontend and backend:

```bash
npm run dev
```

6. Open the frontend at **http://localhost:5173**. The API runs at **http://localhost:5000**.

The SQLite database is created automatically at `server/data/tasks.db` on the first server start. The server inserts sample tasks only when the database is empty.

## Environment configuration

Configuration is read from `server/.env`.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Express API port |
| `DATABASE_FILE` | `./data/tasks.db` | SQLite database file path, relative to `server/` |

Do not commit `.env` or the generated `.db` file. `.env.example` is safe to commit.

## Production build / run

Build the frontend:

```bash
npm run build
```

Start the API:

```bash
npm start
```

For local production preview, in a second terminal run:

```bash
npm run preview --prefix client
```

The Vite development server proxies `/api` requests to the Express server. For a deployed setup, host the built frontend and API under the same origin or configure the frontend proxy/base URL for your hosting provider.

## API reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/tasks` | List tasks; supports `status`, `priority`, `search`, `sort` query parameters |
| GET | `/tasks/:id` | Retrieve one task |
| POST | `/tasks` | Create a task |
| PUT | `/tasks/:id` | Update a task |
| DELETE | `/tasks/:id` | Delete a task |

### Task shape

```json
{
  "title": "Finish assignment",
  "description": "Complete the task manager project",
  "status": "in_progress",
  "priority": "high",
  "dueDate": "2026-12-01"
}
```

Accepted status values: `pending`, `in_progress`, `completed`  
Accepted priority values: `low`, `medium`, `high`

### Example requests

```bash
curl http://localhost:5000/api/tasks
```

```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Read documentation","description":"Review Express docs","status":"pending","priority":"medium","dueDate":"2026-12-01"}'
```

Invalid input returns HTTP `400` with a descriptive error. A missing task returns HTTP `404`. Successful creation returns `201`; successful reads/updates return `200`; successful deletion returns `204`.

## Database schema

The schema and seed data are in `server/src/db.js`. SQLite creates this table:

```sql
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('pending','in_progress','completed')),
  priority TEXT NOT NULL CHECK (priority IN ('low','medium','high')),
  due_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

## Run tests

```bash
npm test
```

The tests cover task creation, validation, retrieval, updating, filtering, and not-found behavior. Tests use an isolated in-memory SQLite database and do not modify your development data.

## Git submission

Create a repository and push the source:

```bash
git init
git add .
git commit -m "Build full-stack task manager"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the remote URL with your own Git repository URL.

## Screenshots / demo

Run the app and capture:
1. Main task list with status/priority filters
2. Create or edit task form
3. Search results and a delete confirmation

You can also record a short screen demonstration showing create → edit → filter/search → delete. Add the images/video to a `screenshots/` folder before committing.

## Project structure

```text
task-manager-assignment/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── api.js
│       └── styles.css
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── db.js
│   │   ├── server.js
│   │   └── validation.js
│   └── test/
│       └── tasks.test.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```
