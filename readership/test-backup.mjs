import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import worker from "./backup-worker.js";

class D1 {
      constructor() { this.db = new DatabaseSync(":memory:"); this.fail = false; }
      prepare(sql) { const db = this.db; return { args: [], bind(...args) { this.args = args; return this; }, async first() { return db.prepare(sql).get(...this.args); }, async all() { return {results: db.prepare(sql).all(...this.args)}; }, run() { return db.prepare(sql).run(...this.args); } }; }
      async batch(statements) { this.db.exec("BEGIN"); try { for (const s of statements) { s.run(); if (this.fail) { this.fail = false; throw Error("injected failure"); } } this.db.exec("COMMIT"); } catch (e) { this.db.exec("ROLLBACK"); throw e; } }

}
const SOURCE = new D1(), BACKUP = new D1();
const table = "CREATE TABLE daily_views(date TEXT, country TEXT, page TEXT, views INTEGER, PRIMARY KEY(date,country,page))";
SOURCE.db.exec(table); BACKUP.db.exec(table);
BACKUP.db.exec("CREATE TABLE backup_state(id INTEGER PRIMARY KEY, complete_through TEXT, pending_day TEXT, cursor_country TEXT, cursor_page TEXT)");
BACKUP.db.exec("INSERT INTO backup_state VALUES(1,'2026-12-26',NULL,NULL,NULL)");
const insert = SOURCE.db.prepare("INSERT INTO daily_views VALUES(?,?,?,?)");
for (let i = 0; i < 401; i++) insert.run("2026-12-27", String.fromCharCode(65 + Math.floor(i / 26), 65 + i % 26), "home", i + 1);
insert.run("2026-12-29", "US", "home", 7);
function run() { let promise; worker.scheduled({scheduledTime: Date.parse("2026-12-29T01:17:00Z")}, {SOURCE, BACKUP}, {waitUntil(p) { promise = p; }}); return promise; }
BACKUP.fail = true;
await assert.rejects(run(), /injected failure/);
assert.equal(BACKUP.db.prepare("SELECT COUNT(*) n FROM daily_views").get().n, 0);
assert.equal(BACKUP.db.prepare("SELECT complete_through FROM backup_state").get().complete_through, "2026-12-26");
await run();
const query = "SELECT * FROM daily_views WHERE date < '2026-12-29' ORDER BY date,country,page";
assert.deepEqual(BACKUP.db.prepare(query).all(), SOURCE.db.prepare(query).all());
assert.equal(BACKUP.db.prepare("SELECT complete_through FROM backup_state").get().complete_through, "2026-12-28");
await run();
assert.equal(BACKUP.db.prepare("SELECT COUNT(*) n FROM daily_views").get().n, 401);
assert.equal(worker.fetch().status, 404);
console.log("backup mock tests passed");
