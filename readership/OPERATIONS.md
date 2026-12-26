# Readership operations

The immutable historical snapshot is `views.json`: 2,268 total views, including 6 unknown visits, and 60 known regions, through 2026-12-26 UTC. New D1 rows start on 2026-12-27 UTC. Never import the historical snapshot as daily rows or add it twice.

The collection Worker stores UTC date, two-letter region, page class and count in `basehc-readership.daily_views`. GPC, DNT and the previous explicit opt-out are respected. IP is used transiently by Cloudflare's rate limiter, not stored in D1. Limits are approximate per Cloudflare location.

`basehc-readership-backup` Worker copies completed UTC days to the separate D1 database of the same name at 01:17 UTC daily. `backup_state.complete_through` is the last completed day; a pending day and cursor indicate an interrupted or partial run. Check both state and row totals after a scheduled run. The backup is in the same Cloudflare account, not an independent provider.

The `Readership snapshot` workflow saves a validated public country aggregate to the `readership-snapshot` branch at 01:37 UTC. It uses the short-lived built-in job token, not a stored key. The map uses this snapshot if the live service is unavailable; it is not a replacement for the daily/page backup.

## Recovery and migration
Pause collection and the backup schedule before restoring. Record and verify `backup_state.complete_through`; export the backup D1 using Cloudflare's documented D1 export tools and retain the original export.

Create a new D1 with the source `daily_views` schema and import only `daily_views` rows from the verified export. Reconcile row counts and sums by date, region and page. Recover any newer source rows separately, without summing duplicate primary keys.

Test on the new database before rebinding the collection Worker; then resume collection and the backup schedule. Keep `views.json` unchanged alongside the restored new rows. Do not expose exports or credentials publicly.

The historical 30-day snapshot lacks daily breakdowns. During the overlap window the map labels the new-system 30-day count as partial rather than inventing the decay of the old total. Once the window starts on or after 2026-12-27, the rolling count is complete.