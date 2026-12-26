import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.js';
const RealDate = Date;
let now = '2026-12-26T12:00:00Z';
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return RealDate.parse(now); } };
const sql = new DatabaseSync(':memory:');
sql.exec("CREATE TABLE daily_views(date TEXT NOT NULL, country TEXT NOT NULL, page TEXT NOT NULL, views INTEGER NOT NULL, PRIMARY KEY(date,country,page))");
const DB = { prepare(q) { return { bind(...v) { return { async run() { return sql.prepare(q).run(...v); }, async all() { return { results: sql.prepare(q).all(...v) }; } }; } }; } };
let allow = true;
const env = { DB, LIMITER: { async limit() { return { success: allow }; } } };
function req(path = '/collect/home', headers = {}, cf = { country: 'US' }) { const r = new Request('https://example.test' + path, {method: path === '/stats' ? 'GET' : 'POST', headers: { Origin: 'https://basehc.github.io', 'CF-Connecting-IP': 'test', 'User-Agent': 'Mozilla/5.0', ...headers } }); r.cf = cf; return r; }
async function call(path, headers, cf) { return worker.fetch(req(path, headers, cf), env); }
const count = () => Number(sql.prepare('SELECT COALESCE(SUM(views),0) AS n FROM daily_views').get().n);
await call('/collect/home'); assert.equal(count(), 0);
now = '2026-12-27T12:00:00Z';
await call('/collect/home'); await call('/collect/home'); assert.equal(count(), 2);
await call('/collect/other', {}, {country:'XX'}); assert.equal(count(), 3);
await call('/collect/home', {'Sec-GPC':'1'}); await call('/collect/home', {DNT:'1'}); await call('/collect/home', {'User-Agent':'crawler'}); await call('/collect/home', {}, {country:'US',botManagement:{verifiedBot:true}}); assert.equal(count(), 3);
assert.equal((await call('/collect/home', {Origin:'https://example.org'})).status, 403); allow = false; assert.equal((await call('/collect/home')).status, 429); allow = true; assert.equal(count(), 3);
const stats = await (await call('/stats')).json(); assert.equal(stats.start, '2026-12-27'); assert.equal(stats.asOf, '2026-12-27'); assert.equal(stats.regions.reduce((n, r) => n + r.total, 0), 3);
console.log('worker simulated D1, boundary, privacy, bot and limiter checks passed');