# Performance testing (k6) — Phase 8

Scripts in this folder implement the project plan's **Phase 8: Performance
with k6**. They run against the app's **mock LLM mode only** (set
`LLM_MODE=mock` when starting the app), so latency reflects the
API/retrieval/app layer rather than real-LLM variance.

## Prerequisites
- [Install k6](https://k6.io/docs/get-started/installation/).
- Start the ShopEase Support Assistant app locally (mock LLM mode), e.g.
  `docker compose up` from the app repo, or run it directly per its README.
- Confirm `BASE_URL` (default `http://localhost:8000`) is reachable:
  `curl http://localhost:8000/health`.

**Important — raise the rate limit before running these scripts.** The app's
default `RATE_LIMIT_PER_MINUTE` is `20`, shared across *all* routes. Even the
1-VU smoke profile sends ~2 requests/sec, which exceeds that limit almost
immediately and causes most requests to fail with HTTP 429 — a false
performance failure, not a real one (confirmed: a run with the default limit
showed `http_req_failed` at ~80% while actual chat latency was fine at
p95≈98ms). Start the app with a much higher limit for all perf profiles
except a dedicated rate-limit exercise:
```powershell
$env:RATE_LIMIT_PER_MINUTE = "1000"
.\.venv\Scripts\python.exe -m app
```
This mirrors the same isolation rule already used for
`tests/api/rate-limit.spec.ts` (see `docs/test-plan.md` Section 4).

## Scripts and profiles

| Script | Profile | Description |
|---|---|---|
| `smoke.js` | Smoke | 1 user for 1 minute — sanity check before heavier runs |
| `load.js` | Load | Ramp to 20 users for 5 minutes |
| `stress.js` | Stress | Ramp from 20 to 100 users to find the breaking point |
| `spike.js` | Spike | Sudden jump to 50 users, then recovery |
| `soak.js` | Soak (optional) | 15 minutes at moderate (10 VU) load |

## Thresholds
Per the project plan, the common thresholds are:
- `http_req_failed < 1%`
- `p(95) < 800ms` for the `/chat` endpoint

`stress.js` and `spike.js` intentionally use a generous informational p(95)
ceiling instead of the strict 800ms bar — their purpose is to find where the
system starts breaking, not to pass/fail at the smoke/load bar.

## Running a script
```powershell
cd shopease-qa-framework
$env:BASE_URL = "http://localhost:8000"
k6 run perf/smoke.js
```

To export a JSON summary (for archiving or CI artifacts):
```powershell
k6 run --summary-export=perf/results/smoke-summary.json perf/smoke.js
```

Run each script in isolation (not concurrently with other perf scripts or the
Playwright suites) so results aren't skewed by unrelated load, consistent with
how `rate-limit.spec.ts` is run in isolation (see `docs/test-plan.md` Section 4).

## Recording results
After each run:
1. Export the JSON summary into `perf/results/<profile>-summary.json`
   (see command above; the `perf/results/` folder is created on first export).
2. Take a screenshot of the terminal summary and save it under
   `docs/perf-results/<profile>-summary.png`.
3. Note the point at which the system started breaking (error rate climbing,
   or p95 degrading sharply) in `docs/perf-results.md`, including the VU count
   and HTTP status codes seen.

**Done when (per the plan):** you have a table of load, stress, and spike
results — see `docs/perf-results.md` for that table and narrative notes.
