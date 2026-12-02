# Bug Report

- **ID:** BUG-013
- **Title:** `/chat` latency degrades past the 2s ceiling under Stress-profile load (100 VUs), while throughput plateaus at ~25 req/s — consistent with single-worker/process saturation
- **Severity:** Medium
- **Component:** API / Performance (deployment configuration — likely Uvicorn/Gunicorn worker count)
- **Environment:** mock-mode (`LLM_PROVIDER=mock`), local Docker, `http://127.0.0.1:8000`, `RATE_LIMIT_PER_MINUTE=10000` (required so the rate limiter itself is not the bottleneck being measured)

## Steps to Reproduce
1. Start the app with `RATE_LIMIT_PER_MINUTE=10000` (the app's configured maximum; higher values fail startup validation in `app/config.py`).
2. Run the k6 Stress profile: `npm run perf:stress` (`perf/stress.js`), which ramps virtual users 0 → 20 → 40 → 60 → 80 → 100 → 0 over 6 minutes, posting to `/chat` with representative in-scope questions (`perf/config.js`).
3. Compare the resulting `http_req_duration{endpoint:chat}` percentiles and overall requests/sec against the Load-profile baseline (20 VUs, `npm run perf:load`).

## Request Payload
`POST /chat` with `{ "message": "<one of the SAMPLE_QUESTIONS in perf/config.js>" }`, repeated at increasing concurrency per the k6 stage ramp in `perf/stress.js`.

## Expected Result
- `/chat` p95 latency should stay within a reasonable ceiling (the suite's informational ceiling is 2000ms) even as concurrency rises toward 100 virtual users.
- Throughput (requests/sec) should scale up with added concurrency, similar to how the Load test (20 VUs) and Spike test (burst to 50 VUs) behave.

## Actual Result
In the conclusive Stress run (9017 requests over 6 minutes, ramping to 100 VUs):
- Error rate stayed negligible: 0.06% (6 failed requests) — this is **not** a correctness/availability failure.
- `/chat` latency climbed well past the 2000ms informational ceiling: p50 (median) = 844.4ms, p90 = 2.17s, **p95 = 2.38s (fails the 2000ms ceiling)**, max = 13.96s.
- Throughput stayed essentially flat at ~25 req/s across the entire 100-VU ramp, instead of scaling up with the increase in concurrent virtual users.
- For comparison, the Load test (20 VUs, 5 minutes, 2351 requests) passed cleanly with p95=103.7ms and 0% errors, and the Spike test (burst to 50 VUs) passed with p95=1.5s and 0% errors — both consistent with the same degradation curve, just not yet past the ceiling at lower concurrency.

QA impact: this is tracked as an **open performance finding**, not a hard test failure — `perf/stress.js`'s only hard threshold is `http_req_failed` (not configured to fail the build on the `p(95)<2000ms` check, which is informational). The finding is documented in `docs/perf-results.md` and `docs/qa-summary-report.md` Section 6, and is filed here as a proper bug report per the Phase 8 follow-up.

## Evidence (response JSON)
From the k6 Stress run summary (`docs/perf-results.md` results table, run dated 2026-11-30, conclusive rerun at `RATE_LIMIT_PER_MINUTE=10000`):
```
Profile: Stress | VUs: up to 100 | Duration: 6m | Requests: 9017
Error rate: 0.06% (6 requests)
Latency (/chat): p50(med)=844.4ms, p90=2.17s, p95=2.38s, max=13.96s
Throughput: ~25 req/s (flat across the whole 100-VU ramp)
```
Compare against Load (20 VUs): p50=66.09ms, p95=103.7ms, 0% errors, ~7.8 req/s.
Compare against Spike (2→50→2 VUs): p50=586.32ms, p95=1.5s (within ceiling), 0% errors, ~18.6 req/s.

## Notes / Suspected Root Cause
Throughput remaining flat (~25 req/s) regardless of whether 20, 60, or 100 virtual users are hitting the app, combined with a negligible error rate (no 5xx/timeouts/connection failures at scale), strongly suggests the app process is **saturating on a single worker/thread** rather than hitting a correctness bug: once the single worker is busy handling one request's retrieval + mock-LLM response cycle, additional concurrent requests queue up and wait rather than being processed in parallel. This produces exactly the observed pattern — latency rises smoothly with concurrency (Load → Spike → Stress) while error rate and throughput stay flat, instead of a cliff-edge failure (crashes, 5xx spikes, connection resets) that would indicate a different kind of bug.

**Suggested fix (dev-side):** run the app with multiple Uvicorn/Gunicorn worker processes (e.g. `uvicorn ... --workers N` or a Gunicorn process manager with Uvicorn workers) in any deployment expected to serve concurrent traffic beyond light/moderate load, and re-run the Stress profile (`npm run perf:stress`) afterward to confirm throughput scales and p95 latency stays under the 2000ms ceiling at 100 VUs.

**QA follow-up:** no code/test changes needed on the QA side — `perf/stress.js` and its informational threshold already catch this; this report formalizes the finding that was previously only noted in `docs/perf-results.md` and `docs/qa-summary-report.md`. Once the app team deploys a multi-worker configuration, re-run `npm run perf:stress` and update `docs/perf-results.md` + this report with the new results, closing this out if throughput scales and p95 stays under ceiling.
