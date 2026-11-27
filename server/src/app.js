import express from "express";
import cors from "cors";
import { createDatabase, mapTask } from "./db.js";
import { validateTask, STATUSES, PRIORITIES } from "./validation.js";

export function createApp({ db = createDatabase() } = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

  app.get("/api/tasks", (req, res) => {
    const { status, priority, search = "", sort = "newest" } = req.query;
    if (status && status !== "all" && !STATUSES.includes(status)) {
      return res.status(400).json({ error: "Invalid status filter." });
    }
    if (priority && priority !== "all" && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: "Invalid priority filter." });
    }
    if (typeof search !== "string" || search.length > 120) {
      return res.status(400).json({ error: "Search must be 120 characters or fewer." });
    }

    const orderBy = {
      newest: "created_at DESC, id DESC",
      dueDate: "due_date ASC, id DESC",
      priority: "CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, due_date ASC"
    }[sort];
    if (!orderBy) return res.status(400).json({ error: "Invalid sort option." });

    const clauses = [];
    const params = [];
    if (status && status !== "all") { clauses.push("status = ?"); params.push(status); }
    if (priority && priority !== "all") { clauses.push("priority = ?"); params.push(priority); }
    if (search.trim()) { clauses.push("LOWER(title) LIKE LOWER(?)"); params.push(`%${search.trim()}%`); }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = db.prepare(`SELECT * FROM tasks ${where} ORDER BY ${orderBy}`).all(...params);
    res.json({ data: rows.map(mapTask), count: rows.length });
  });

  app.get("/api/tasks/:id", (req, res) => {
    const task = mapTask(db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id));
    if (!task) return res.status(404).json({ error: "Task not found." });
    res.json({ data: task });
  });

  app.post("/api/tasks", (req, res) => {
    const result = validateTask(req.body);
    if (!result.valid) return res.status(400).json({ error: "Validation failed.", details: result.errors });
    const { title, description, status, priority, dueDate } = result.value;
    const info = db.prepare(`
      INSERT INTO tasks (title, description, status, priority, due_date)
      VALUES (?, ?, ?, ?, ?)
    `).run(title, description, status, priority, dueDate);
    const task = mapTask(db.prepare("SELECT * FROM tasks WHERE id = ?").get(info.lastInsertRowid));
    res.status(201).json({ message: "Task created.", data: task });
  });

  app.put("/api/tasks/:id", (req, res) => {
    const exists = db.prepare("SELECT id FROM tasks WHERE id = ?").get(req.params.id);
    if (!exists) return res.status(404).json({ error: "Task not found." });
    const result = validateTask(req.body);
    if (!result.valid) return res.status(400).json({ error: "Validation failed.", details: result.errors });
    const { title, description, status, priority, dueDate } = result.value;
    db.prepare(`
      UPDATE tasks SET title = ?, description = ?, status = ?, priority = ?,
      due_date = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `).run(title, description, status, priority, dueDate, req.params.id);
    res.json({ message: "Task updated.", data: mapTask(db.prepare("SELECT * FROM tasks WHERE id = ?").get(req.params.id)) });
  });

  app.delete("/api/tasks/:id", (req, res) => {
    const result = db.prepare("DELETE FROM tasks WHERE id = ?").run(req.params.id);
    if (!result.changes) return res.status(404).json({ error: "Task not found." });
    res.status(204).end();
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && "body" in err) {
      return res.status(400).json({ error: "Request body must contain valid JSON." });
    }
    console.error(err);
    res.status(500).json({ error: "Internal server error." });
  });

  return app;
}