import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export function createDatabase(filename = path.resolve(here, "../data/tasks.db")) {
  if (filename !== ":memory:") fs.mkdirSync(path.dirname(filename), { recursive: true });
  const db = new Database(filename);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK (status IN ('pending','in_progress','completed')),
      priority TEXT NOT NULL CHECK (priority IN ('low','medium','high')),
      due_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const count = db.prepare("SELECT COUNT(*) AS count FROM tasks").get().count;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO tasks (title, description, status, priority, due_date)
      VALUES (?, ?, ?, ?, ?)
    `);
    const seed = db.transaction(() => {
      insert.run("Plan weekly goals", "Choose the most important outcomes for this week.", "pending", "high", "2026-12-02");
      insert.run("Review project notes", "Organize notes and identify outstanding work.", "in_progress", "medium", "2026-12-04");
      insert.run("Send meeting summary", "Share decisions and action items with the team.", "completed", "low", "2026-11-25");
    });
    seed();
  }
  return db;
}

export function mapTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}