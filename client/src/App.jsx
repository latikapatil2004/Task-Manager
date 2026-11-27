import { useCallback, useEffect, useMemo, useState } from "react";
import { taskApi } from "./api.js";

const EMPTY_FORM = { title: "", description: "", status: "pending", priority: "medium", dueDate: "" };
const STATUS_LABELS = { pending: "To do", in_progress: "In progress", completed: "Completed" };

function formatDate(value) {
  if (!value) return "No due date";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric", month: "short", year: "numeric"
  });
}

function TaskForm({ initial, onSave, onCancel, saving }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!form.title.trim() || !form.dueDate) {
      setError("Title and due date are required.");
      return;
    }
    try {
      await onSave({ ...form, title: form.title.trim(), description: form.description.trim() });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="task-form" onSubmit={submit}>
      <div className="form-heading">
        <div><p className="eyebrow">{initial.id ? "UPDATE TASK" : "NEW TASK"}</p><h2>{initial.id ? "Edit task" : "Create a task"}</h2></div>
        <button type="button" className="icon-button" onClick={onCancel} aria-label="Close form">×</button>
      </div>
      <label>Task title <span className="required">*</span>
        <input name="title" value={form.title} onChange={change} maxLength="120" placeholder="e.g. Prepare project presentation" required autoFocus />
      </label>
      <label>Description
        <textarea name="description" value={form.description} onChange={change} maxLength="2000" rows="3" placeholder="Add a few details about this task..." />
      </label>
      <div className="form-grid">
        <label>Status
          <select name="status" value={form.status} onChange={change}>
            <option value="pending">To do</option><option value="in_progress">In progress</option><option value="completed">Completed</option>
          </select>
        </label>
        <label>Priority
          <select name="priority" value={form.priority} onChange={change}>
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
          </select>
        </label>
      </div>
      <label>Due date <span className="required">*</span>
        <input type="date" name="dueDate" value={form.dueDate} onChange={change} required />
      </label>
      {error && <p className="inline-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="button" className="button button-ghost" onClick={onCancel}>Cancel</button>
        <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving..." : initial.id ? "Save changes" : "Create task"}</button>
      </div>
    </form>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  return (
    <article className={`task-card ${task.status === "completed" ? "is-complete" : ""}`}>
      <button className={`check-button ${task.status === "completed" ? "checked" : ""}`}
        onClick={() => onStatusChange(task, task.status === "completed" ? "pending" : "completed")}
        aria-label={task.status === "completed" ? "Mark as to do" : "Mark as completed"}>{task.status === "completed" ? "✓" : ""}</button>
      <div className="task-main">
        <div className="task-title-row"><h3>{task.title}</h3><span className={`priority priority-${task.priority}`}>{task.priority}</span></div>
        {task.description && <p className="task-description">{task.description}</p>}
        <div className="task-meta">
          <span className={`status status-${task.status}`}><i />{STATUS_LABELS[task.status]}</span>
          <span className="due-date">◷ {formatDate(task.dueDate)}</span>
        </div>
      </div>
      <div className="task-actions">
        <button className="text-button" onClick={() => onEdit(task)}>Edit</button>
        <button className="text-button danger-text" onClick={() => onDelete(task)}>Delete</button>
      </div>
    </article>
  );
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [filters, setFilters] = useState({ search: "", status: "all", priority: "all", sort: "newest" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await taskApi.list(filters);
      setTasks(result.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  const counts = useMemo(() => ({
    all: tasks.length,
    completed: tasks.filter((task) => task.status === "completed").length
  }), [tasks]);

  function openCreate() { setEditing(null); setFormOpen(true); }
  function openEdit(task) {
    setEditing({ ...task });
    setFormOpen(true);
  }

  async function saveTask(values) {
    setSaving(true);
    try {
      if (editing) await taskApi.update(editing.id, values);
      else await taskApi.create(values);
      setFormOpen(false);
      setEditing(null);
      setNotice(editing ? "Task updated successfully." : "Task created successfully.");
      await loadTasks();
    } finally {
      setSaving(false);
    }
  }

  async function deleteTask(task) {
    const confirmed = window.confirm(`Delete "${task.title}"? This action cannot be undone.`);
    if (!confirmed) return;
    try {
      await taskApi.remove(task.id);
      setNotice("Task deleted successfully.");
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeStatus(task, status) {
    try {
      await taskApi.update(task.id, { ...task, status });
      setNotice("Task status updated.");
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar"><a className="brand" href="#"><span className="brand-mark">✓</span> taskflow</a><span className="topbar-caption">PERSONAL WORKSPACE</span></header>
      <main className="content">
        <section className="welcome-row">
          <div><p className="eyebrow">YOUR WORKSPACE</p><h1>Tasks, <span>under control.</span></h1><p className="subtitle">Keep your day focused. One task at a time.</p></div>
          <button className="button button-primary add-button" onClick={openCreate}><span>＋</span> Add new task</button>
        </section>

        <section className="stats-row" aria-label="Task summary">
          <div className="stat-card"><span className="stat-icon purple">▤</span><div><strong>{counts.all}</strong><span>Tasks shown</span></div></div>
          <div className="stat-card"><span className="stat-icon green">✓</span><div><strong>{counts.completed}</strong><span>Completed</span></div></div>
          <div className="stat-card"><span className="stat-icon orange">◷</span><div><strong>{tasks.filter(t => t.status !== "completed").length}</strong><span>Still active</span></div></div>
        </section>

        <section className="list-section">
          <div className="list-heading"><div><h2>Your tasks</h2><p>Manage and track everything on your list.</p></div><span className="task-count">{tasks.length} {tasks.length === 1 ? "TASK" : "TASKS"}</span></div>
          <div className="toolbar">
            <div className="search-box"><span>⌕</span><input aria-label="Search tasks by title" placeholder="Search tasks..." value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))} /></div>
            <select aria-label="Filter by status" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}><option value="all">All statuses</option><option value="pending">To do</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select>
            <select aria-label="Filter by priority" value={filters.priority} onChange={e => setFilters(f => ({ ...f, priority: e.target.value }))}><option value="all">All priorities</option><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select>
            <select aria-label="Sort tasks" value={filters.sort} onChange={e => setFilters(f => ({ ...f, sort: e.target.value }))}><option value="newest">Newest first</option><option value="dueDate">Due date</option><option value="priority">Priority</option></select>
          </div>

          {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div>}
          {error && <div className="error-banner" role="alert">{error}<button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}
          {loading ? <div className="state-panel"><span className="spinner" /><p>Loading your tasks...</p></div> :
            tasks.length === 0 ? <div className="state-panel empty-state"><span className="empty-icon">▤</span><h3>No tasks found</h3><p>{filters.search || filters.status !== "all" || filters.priority !== "all" ? "Try changing your search or filters." : "Create your first task to get started."}</p>{!filters.search && filters.status === "all" && filters.priority === "all" && <button className="button button-primary" onClick={openCreate}>Create a task</button>}</div> :
            <div className="task-list">{tasks.map(task => <TaskCard key={task.id} task={task} onEdit={openEdit} onDelete={deleteTask} onStatusChange={changeStatus} />)}</div>}
        </section>
        <footer>Made to keep your work moving <span>·</span> TaskFlow</footer>
      </main>

      {formOpen && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setFormOpen(false); }}>
        <div className="modal" role="dialog" aria-modal="true" aria-label={editing ? "Edit task" : "Create task"}>
          <TaskForm key={editing?.id || "new"} initial={editing || EMPTY_FORM} onSave={saveTask} onCancel={() => setFormOpen(false)} saving={saving} />
        </div>
      </div>}
    </div>
  );
}