export const STATUSES = ["pending", "in_progress", "completed"];
export const PRIORITIES = ["low", "medium", "high"];

export function validateTask(input) {
  const errors = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { valid: false, errors: { body: "A JSON object is required." } };
  }

  const title = typeof input.title === "string" ? input.title.trim() : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";
  const status = input.status;
  const priority = input.priority;
  const dueDate = input.dueDate;

  if (!title) errors.title = "Title is required.";
  else if (title.length > 120) errors.title = "Title must be 120 characters or fewer.";

  if (typeof input.description !== "string") errors.description = "Description must be text.";
  else if (description.length > 2000) errors.description = "Description must be 2000 characters or fewer.";

  if (!STATUSES.includes(status)) errors.status = `Status must be one of: ${STATUSES.join(", ")}.`;
  if (!PRIORITIES.includes(priority)) errors.priority = `Priority must be one of: ${PRIORITIES.join(", ")}.`;

  if (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
      Number.isNaN(Date.parse(`${dueDate}T00:00:00Z`)) ||
      new Date(`${dueDate}T00:00:00Z`).toISOString().slice(0, 10) !== dueDate) {
    errors.dueDate = "A valid due date is required (YYYY-MM-DD).";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    value: { title, description, status, priority, dueDate }
  };
}