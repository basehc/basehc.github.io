import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const date = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(Date.parse(x+'T00:00:00Z')) && new Date(x+'T00:00:00Z').toISOString().slice(0,10) === x;
function valid(s) { if (!s || s.version !== 1 || s.start !== '2026-12-27' || !date(s.asOf) || s.asOf < '2026-12-26' || !date(s.recentStart) || s.recentStart !== new Date(Date.parse(s.asOf+'T00:00:00Z')-29*86400000).toISOString().slice(0,10) || !Array.isArray(s.regions) || (s.asOf < s.start && s.regions.length)) return false; const seen = new Set(); return s.regions.every(r => r && /^[A-Z]{2}$/.test(r.country) && !seen.has(r.country) && (seen.add(r.country), true) && Number.isSafeInteger(r.total) && r.total >= 0 && Number.isSafeInteger(r.recent) && r.recent >= 0 && r.recent <= r.total); }
const response = await fetch('https://basehc-readership.yinhengchuang.workers.dev/stats', { signal: AbortSignal.timeout(15000), cache: 'no-store' });
if (!response.ok) throw new Error('Snapshot fetch failed: '+response.status);
const current = await response.json();
if (!valid(current) || current.asOf !== new Date().toISOString().slice(0,10)) throw new Error('Invalid or stale snapshot');
const previousPath = process.argv[3];
if (previousPath && existsSync(previousPath)) { const previous = JSON.parse(readFileSync(previousPath,'utf8')); if (!valid(previous) || previous.asOf > current.asOf) throw new Error('Invalid previous snapshot'); const totals = new Map(current.regions.map(r => [r.country,r.total])); if (previous.regions.some(r => (totals.get(r.country) ?? 0) < r.total)) throw new Error('Snapshot totals regressed'); }
if (!process.argv[2]) throw new Error('Output path required');
writeFileSync(process.argv[2], JSON.stringify({version:1,start:current.start,asOf:current.asOf,recentStart:current.recentStart,regions:current.regions.map(({country,total,recent}) => ({country,total,recent}))},null,2)+'\n');
