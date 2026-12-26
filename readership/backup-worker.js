const PAGE_SIZE = 200;
const MAX_PAGES = 40;

function nextDay(value) {
  return new Date(Date.parse(value + "T00:00:00Z") + 86400000).toISOString().slice(0, 10);
}

async function backup(env, now) {
  let state = await env.BACKUP.prepare("SELECT complete_through, pending_day, cursor_country, cursor_page FROM backup_state WHERE id = 1").first();
  if (!state) throw new Error("Missing backup state");
  const today = new Date(now).toISOString().slice(0, 10);
  for (let i = 0; i < MAX_PAGES; i++) {
    const day = state.pending_day || nextDay(state.complete_through);
    if (day >= today) return;
    const country = state.pending_day ? (state.cursor_country || "") : "";
    const page = state.pending_day ? (state.cursor_page || "") : "";
    const result = await env.SOURCE.prepare("SELECT date, country, page, views FROM daily_views WHERE date = ? AND (country > ? OR (country = ? AND page > ?)) ORDER BY country, page LIMIT 200").bind(day, country, country, page).all();
    const rows = result.results;
    const statements = [];
    for (let j = 0; j < rows.length; j += 20) {
      const chunk = rows.slice(j, j + 20);
      const slots = chunk.map(() => "(?,?,?,?)").join(",");
      const args = chunk.flatMap(row => [row.date, row.country, row.page, row.views]);
      const sql = "INSERT INTO daily_views (date, country, page, views) VALUES " + slots + " ON CONFLICT(date, country, page) DO UPDATE SET views = excluded.views";
      statements.push(env.BACKUP.prepare(sql).bind(...args));
    }
    const complete = rows.length < PAGE_SIZE;
    const last = rows[rows.length - 1];
    const next = complete
      ? {complete_through: day, pending_day: null, cursor_country: null, cursor_page: null}
      : {complete_through: state.complete_through, pending_day: day, cursor_country: last.country, cursor_page: last.page};
    const update = env.BACKUP.prepare("UPDATE backup_state SET complete_through = ?, pending_day = ?, cursor_country = ?, cursor_page = ? WHERE id = 1");
    statements.push(update.bind(next.complete_through, next.pending_day, next.cursor_country, next.cursor_page));
    await env.BACKUP.batch(statements);
    state = next;
  }
}

export default {
  fetch() { return new Response("Not found", {status: 404}); },
  scheduled(controller, env, ctx) {
    ctx.waitUntil(backup(env, controller.scheduledTime));
  }
};
