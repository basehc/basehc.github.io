// Anonymous daily aggregates. The historical snapshot ends on 2026-12-26 UTC.
const START = '2026-12-27';
const ORIGIN = 'https://basehc.github.io';
const COLLECT_HEADERS = {'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600', 'Cache-Control': 'no-store'};
const JSON_HEADERS = {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'};
const empty = (status = 204) => new Response(null, {status, headers: COLLECT_HEADERS});
const json = (value, status = 200) => new Response(JSON.stringify(value), {status, headers: JSON_HEADERS});
async function limited(env, request, kind) {
    const ip = request.headers.get('CF-Connecting-IP');
    if (!ip || !env.LIMITER) return true;
    const result = await env.LIMITER.limit({key: kind + ':' + ip});
    return !result.success;
}
async function collect(request, env, page, today) {
    if (request.headers.get('Origin') !== ORIGIN) return empty(403);
    if (request.method === 'OPTIONS') return empty();
    if (request.method !== 'POST') return empty(405);
    if (request.headers.get('Sec-GPC') === '1' || request.headers.get('DNT') === '1' || today < START) return empty();
    const ua = request.headers.get('User-Agent') || '';
    const bot = request.cf?.botManagement;
    if (!ua || /bot|crawler|spider|headless|preview|slurp|curl|wget/i.test(ua) || bot?.verifiedBot || (bot?.score > 0 && bot.score < 30)) return empty();
    if (await limited(env, request, 'collect')) return empty(429);
    const raw = request.cf?.country || '';
    const country = /^[A-Z]{2}$/.test(raw) ? raw : 'XX';
    await env.DB.prepare('INSERT INTO daily_views(date,country,page,views) VALUES(?,?,?,1) ON CONFLICT(date,country,page) DO UPDATE SET views=views+1').bind(today, country, page).run();
    return empty();
}
async function stats(env, today) {
    const recentStart = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
    const sql = 'SELECT country, SUM(views) AS total, SUM(CASE WHEN date >= ? THEN views ELSE 0 END) AS recent FROM daily_views WHERE date >= ? AND date <= ? GROUP BY country ORDER BY country';
    const result = await env.DB.prepare(sql).bind(recentStart, START, today).all();
    return json({version: 1, start: START, asOf: today, recentStart, regions: result.results});
}
export default {
    async fetch(request, env) {
        try {
            const url = new URL(request.url);
            const today = new Date().toISOString().slice(0, 10);
            if (url.pathname === '/stats' && request.method === 'GET') return (await limited(env, request, 'stats')) ? json({error: 'rate limited'}, 429) : await stats(env, today);
            const match = url.pathname.match(/^\/collect\/(home|publication|research|other)$/);
            if (match) return await collect(request, env, match[1], today);
            return json({error: 'not found'}, 404);
        } catch {
            return json({error: 'unavailable'}, 503);
        }
    }
}