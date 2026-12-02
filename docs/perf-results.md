# Performance results — Phase 8 (k6)

Record one run per profile here after executing the scripts in `perf/`.
Attach the corresponding JSON summary under `perf/results/` and a screenshot
under `docs/perf-results/`.

## Environment
- App commit/revision tested: _fill in_
- `LLM_MODE`: mock
- Date/time of run: 2026-11-29 (smoke, load), 2026-11-30 (stress rerun — conclusive)
- Machine/environment notes: _fill in_
- Note: `RATE_LIMIT_PER_MINUTE` must be raised before running perf scripts —
  the default `20` (shared across all routes) causes most requests to fail
  with 429 under even light load. See `perf/README.md`.
- Follow-up note: `1000`/min is still too low once concurrency rises toward
  60-100 VUs. For stress and spike specifically, use `RATE_LIMIT_PER_MINUTE=10000`
  (the app's maximum, enforced by `app/config.py` — higher values such as
  `100000` fail startup validation) so the rate limiter itself doesn't become
  the thing being measured instead of the app's real capacity.

## Results table

| Profile | VUs | Duration | Requests | Error rate | p50 (ms) | p95 (ms) | p99 (ms) | Notes |
|---|---|---|---|---|---|---|---|---|
| Smoke | 1 | 1m | 94 | 0.00% | 43.13 | 106.95 (chat) | _fill in_ | Passed after restarting app with RATE_LIMIT_PER_MINUTE=1000. First run (default limit=20) failed with 79.59% http_req_failed — rate-limit artifact, not a real perf issue. |
| Load | 20 | 5m | 2351 | 0.00% | 66.09 | 103.7 | _fill in_ | Clean pass — no degradation at sustained 20 VUs. avg=70.55ms, max=172.23ms. Throughput ~7.8 req/s. |
| Stress | up to 100 | 6m | 9017 | 0.06% (6 requests) | 844.4 (med) | 2.38s (chat) — **fails 2000ms ceiling** | _fill in_ | Rerun with RATE_LIMIT_PER_MINUTE=10000 — conclusive. Error rate is negligible (no rate-limit contamination), so the failing signal is latency: avg=997.12ms, p90=2.17s, p95=2.38s, max=13.96s on `/chat`. Throughput held at ~25 req/s across the whole 100-VU ramp. First stress attempt (limit=1000, 67.33% failures) is superseded — it was a rate-limit artifact, not a real result. |
| Spike | 2→50→2 | 2m | 2244 | 0.00% | 586.32 (med) | 1.5s (chat) — within 2000ms ceiling | _fill in_ | Passed cleanly at RATE_LIMIT_PER_MINUTE=10000. avg=611.63ms, p90=1.26s, max=2.15s. Throughput ~18.6 req/s. No errors/429s during the sudden jump to 50 VUs or the drop back to 2 VUs — the app absorbed the spike without failing requests, though latency rose in line with concurrency (consistent with the Stress-test finding). |
| Soak (optional) | 10 | 15m | 4340 | 0.23% (10 requests) | 45.92 (med) | 64.81ms (chat) — passes 800ms threshold | _fill in_ | **Passed (confirmed rerun)** with RATE_LIMIT_PER_MINUTE=10000 correctly set: both thresholds met (`http_req_failed`<1% at 0.23%, `p(95)<800ms` at 64.81ms). avg=75.34ms, max=12.04s (isolated outlier). No sustained degradation or leak over 15 minutes at 10 VUs. The earlier 100% failure run is confirmed to have been caused by the app process not having RATE_LIMIT_PER_MINUTE set (default 20/min), not a real app bug — see retraction below. |

## Where the system breaks
The conclusive stress run (RATE_LIMIT_PER_MINUTE=10000, ramp to 100 VUs over
6 minutes) shows the system does **not** fail by returning errors — only
0.06% of 9017 requests failed (6 requests), and throughput stayed flat at
~25 req/s throughout. Instead, it breaks by **latency degradation under
concurrency**: `/chat` p95 crossed the 2000ms informational ceiling (2.38s),
median latency rose to 844ms (vs. ~66ms at 20 VUs in the Load test), and the
worst-case request took almost 14 seconds. Since throughput is flat rather
than scaling with VUs, the app is very likely saturating on a **single
worker/process**, so added concurrency mostly means requests queue up
waiting for the prior request's retrieval + mock-LLM response to finish,
rather than being processed in parallel. There is no evidence of 5xx errors,
timeouts, or connection failures at scale — the bottleneck is response time,
not availability. Dominant error type: effectively none (only 6 failed
checks out of 9017, cause not isolated — likely a handful of true timeouts
at peak concurrency rather than a systemic issue).

The Spike test (sudden jump from 2 to 50 VUs, held for 1 minute, then
dropped back to 2 VUs) confirms this is a smooth, predictable degradation
rather than a cliff-edge failure: at 50 VUs the app stayed fully available
(0% errors, 2244/2244 checks passed) with p95=1.5s — worse than Load (20 VUs,
p95≈104ms) but still under the 2000ms informational ceiling and well short of
the Stress test's 2.38s at 100 VUs. There was no error spike or timeout burst
during the sudden ramp-up or the ramp-down, so the app does not show
instability or crash-prone behavior under a traffic spike — it simply gets
slower as concurrency rises, consistent with single-worker request queuing.

The Soak test (10 VUs sustained for 15 minutes) initially appeared to fail
completely (100% of 1320 requests), with suspiciously long durations
(avg=4.86s, max=18.77s) suggesting a possible sustained-load resource leak.
A confirmed rerun with `RATE_LIMIT_PER_MINUTE=10000` correctly set on the
app process resolved this: 4340 requests over 15 minutes passed both
thresholds (p95=64.81ms, failure rate=0.23%), with no sign of degradation
or leak over time. **Root cause of the original failure: the app process
for that run did not have `RATE_LIMIT_PER_MINUTE=10000` set**, so it was
rejecting/queuing requests behind the default 20/min limit for the full
15-minute duration — this was a test-setup mistake, not an app defect.
There is no evidence of a genuine memory/resource leak at moderate
sustained load (10 VUs, 15 minutes).

## Follow-up
- [x] File a performance finding: `/chat` p95 latency degrades well past the
  800ms Load-test bar once concurrency approaches 100 VUs on a single worker
  — filed as `docs/bug-reports/BUG-013-stress-single-worker-latency.md`,
  recommending multi-worker (Uvicorn/Gunicorn) deployment testing and a
  Stress-profile rerun to confirm throughput scales and p95 stays under
  the 2000ms ceiling.
- [x] Soak test — resolved. First attempt's 100% failure was a test-setup
  mistake (RATE_LIMIT_PER_MINUTE not set on the app process). Confirmed
  rerun with the limit set passed cleanly with no evidence of a sustained-
  load leak or degradation.
- [ ] Decide whether `perf.yml` (Phase 9, manual `workflow_dispatch`) should
  run these scripts in CI.
