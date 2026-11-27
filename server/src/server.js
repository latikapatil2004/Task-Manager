import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDatabase } from "./db.js";
import { createApp } from "./app.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const databaseFile = process.env.DATABASE_FILE || "./data/tasks.db";
const resolvedDatabase = path.isAbsolute(databaseFile) ? databaseFile : path.resolve(here, "..", databaseFile);
const db = createDatabase(resolvedDatabase);
const app = createApp({ db });
const port = Number(process.env.PORT) || 5000;

app.listen(port, () => {
  console.log(`Task Manager API running at http://localhost:${port}`);
  console.log(`SQLite database: ${resolvedDatabase}`);
});