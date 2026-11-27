import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/db.js";

function setup() {
  const db = createDatabase(":memory:");
  const app = createApp({ db });
  return { app, db };
}
const validTask = {
  title: "Prepare demo",
  description: "Create a short walkthrough",
  status: "pending",
  priority: "high",
  dueDate: "2026-12-10"
};

test("creates and retrieves a task", async () => {
  const { app, db } = setup();
  const created = await request(app).post("/api/tasks").send(validTask).expect(201);
  assert.equal(created.body.data.title, validTask.title);
  await request(app).get(`/api/tasks/${created.body.data.id}`).expect(200);
  db.close();
});

test("rejects invalid task input", async () => {
  const { app, db } = setup();
  const response = await request(app).post("/api/tasks").send({ ...validTask, status: "started" }).expect(400);
  assert.ok(response.body.details.status);
  db.close();
});

test("updates and filters tasks", async () => {
  const { app, db } = setup();
  const created = await request(app).post("/api/tasks").send(validTask).expect(201);
  await request(app).put(`/api/tasks/${created.body.data.id}`)
    .send({ ...validTask, status: "completed" }).expect(200);
  const list = await request(app).get("/api/tasks?status=completed&priority=high").expect(200);
  assert.equal(list.body.count, 1);
  db.close();
});

test("returns 404 for missing task and deletes existing task", async () => {
  const { app, db } = setup();
  await request(app).get("/api/tasks/9999").expect(404);
  const created = await request(app).post("/api/tasks").send(validTask).expect(201);
  await request(app).delete(`/api/tasks/${created.body.data.id}`).expect(204);
  await request(app).delete(`/api/tasks/${created.body.data.id}`).expect(404);
  db.close();
});