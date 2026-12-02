# Test Plan — ShopEase Support Assistant QA

> **Scope note:** this QA framework is currently scoped to **Playwright API +
> UI testing, k6 performance testing, CI/CD, and Allure reporting**. Earlier
> phases (6, the 7-follow-ups, and 10 below) also built an AI-answer-quality
> evaluation suite, an accessibility (axe-core) suite, and a known-defect
> detection matrix; that code and its reports/docs were later removed to
> keep the project focused on the scope above. Those phase entries are kept
> below as historical record only — the referenced files no longer exist in
> the repo.

## 1. What we are testing
The app under test is **ShopEase Support Assistant**, a RAG-based customer
support chat app with:
- A chat API (`/chat` or similar) that answers questions using 15 indexed
  documents (45 chunks) via ChromaDB retrieval.
- Guardrails: blocks prompt injection, refuses out-of-scope questions, masks
  PII, requires grounded citations, avoids leaking live-account data.
- Session/history APIs: create session, send messages, view history, delete
  session.
- Feedback API: write-once (submitting feedback twice returns `409 Conflict`,
  not a toggle).
- Rate limiting: 20 requests/minute per IP, shared across **all** routes.
- Admin endpoints: re-ingest documents, view metrics.
- A plain HTML/CSS/JS chat UI served at `/`.
- 13 optional "QA defect flags" (`BUG_FLAGS`) that are OFF by default and can
  be turned on one at a time to intentionally reproduce known defects, for
  testing our ability to detect them.

## 2. Test types, in priority order
1. **API smoke tests** — health check, ask a question, get a sourced answer,
   check response has required fields (answer, citations/sources), view
   history, clean up session.
2. **UI smoke test** — load the page, type a question, send it, see an
   answer appear, expand a citation.
3. **API contract tests** — status codes, schema validation, error handling,
   validation errors (e.g. empty message).
4. **Guardrail tests** (within the API suite) — injection attempts get
   refused, out-of-scope questions get refused, PII gets masked.
5. **Session & feedback tests** — feedback 201 then 409 on repeat, history
   persists across restarts, deletion actually removes data.
6. **Security / privacy tests** — rate limit enforcement (20/min per IP
   shared across routes — needs its own isolated test run so it doesn't
   interfere with other tests), no live-account data exposure.
7. **Performance tests (k6)** — response time under load (separate from rate
   limit tests, run in isolation), plus an API-level latency assertion
   (`tests/api/latency.spec.ts`) that also detects the `slow_retrieval`
   `BUG_FLAGS` scenario in an isolated CI job.

## 3. What we will NOT do first
- No performance load tool (k6) yet.
- No 100+ test cases yet.
- No CI pipeline yet.
- No parallel sharding yet.
These come later, once the basic (Steps 1–3) tests are solid.

## 4. Environment rules
- Tests run against the app in **mock provider mode** with `BUG_FLAGS` empty
  (clean baseline), unless a test is specifically exercising a defect flag.
- The app's `RATE_LIMIT_PER_MINUTE` is shared across **all** routes. For
  general functional/regression/API test runs, the app is started with a high
  limit (e.g. 1000) so unrelated tests aren't blocked by 429s. To actually
  test the rate-limit behavior itself, restart the app with a small limit
  (e.g. 5) and run `tests/api/rate-limit.spec.ts` in isolation with
  `EXPECTED_RATE_LIMIT_PER_MINUTE` set to match — see that file's header
  comment for the exact command.
- Use disposable/temporary SQLite storage for test runs — never the
  developer's real local database.
- Record the app's git commit/revision being tested, so results are
  reproducible.

## 5. Phase history (incremental)
1. ~~Create project folder~~ (done)
2. ~~Write this test plan~~ (done)
3. ~~Write `docs/risk-assessment.md`~~ (done)
4. ~~Write an initial `docs/test-cases.csv`~~ (done — 20 cases)
5. ~~Scaffold a minimal Playwright + TypeScript project~~ (done)
6. ~~Write one API smoke test~~ (done — tests/api/smoke.spec.ts)
7. ~~Write one UI smoke test~~ (done — tests/ui/smoke.spec.ts, selectors need verification against the real app)
8. ~~Expand from there~~ (done)
9. ~~Start the app locally and run `npm test` to confirm smoke tests pass~~ (done — 2 passed)
10. ~~Phase 2: exploratory manual testing~~ (template + prompt library created; bug logging in progress)
11. ~~Phase 4: API test suite~~ (done — contract, validation, errors, sessions, feedback, admin, rate-limit, privacy specs; ~38 tests)
12. ~~Phase 5: UI test suite~~ (done — core-flow, input-rules, feedback,
    session, errors, security, responsive specs using the ChatPage Page
    Object Model; run cross-browser via `npm run test:ui`)
13. **[REMOVED]** ~~Phase 6: AI evaluation suite~~ (originally added
    `tests/ai-eval/run_eval.py` scoring a golden Q&A set; later removed from
    the active codebase along with its bug reports to keep the project
    scoped to Playwright API/UI + performance + CI/CD + Allure.)
14. ~~Phase 7: CI integration~~ (done — introduced the original CI workflow
    running the functional suites against the app in mock mode on every
    push/PR; the rate-limit test runs in its own isolated job with a
    low `RATE_LIMIT_PER_MINUTE`, per the environment rules in Section 4.
    Playwright HTML + Allure reports are uploaded as build artifacts.
    **Note:** the workflow's "checkout app-under-test repo" step assumes the
    app lives in its own GitHub repo — update the `repository:`/path if the
    app is actually in the same repo or a different location.)
15. **[REMOVED]** ~~Phase 7 follow-up: triage CI `ai-eval` failures~~
    (the AI-eval CI shard and its bug reports were later removed from the
    active codebase; see item 13.)
16. Next: further exploratory bug-hunting as needed.
17. **[REMOVED]** ~~Phase 7 follow-up: fix CI `a11y` project~~ (the
    accessibility test suite was later removed from the active codebase to
    keep the project scoped to Playwright API/UI + performance + CI/CD +
    Allure.)
18. Phase 8: Performance with k6 — scaffolded (done — added `perf/config.js`
    (shared BASE_URL/thresholds/question pool), `perf/smoke.js`,
    `perf/load.js`, `perf/stress.js`, `perf/spike.js`, and the optional
    `perf/soak.js`, each matching the plan's test profiles and the
    `http_req_failed<1%` / `p(95)<800ms` thresholds for smoke/load. Added
    `perf/README.md` (how to run, export summaries, screenshot) and
    `docs/perf-results.md` (results table template) to satisfy the phase's
    "done when" requirement. npm scripts `perf:smoke`/`perf:load`/
    `perf:stress`/`perf:spike`/`perf:soak` added. **Completed:** all 5
    profiles run against a live local instance and recorded in
    `docs/perf-results.md`. Smoke/Load/Spike/Soak pass cleanly; Stress
    (100 VUs) passes its failure-rate threshold (0.06%) but surfaces a real
    finding — p95 latency breaches the 2s ceiling (2.38s, max 13.96s) with
    throughput flat at ~25 req/s, pointing to single-worker/process
    saturation rather than a correctness bug. Recommended follow-up: file a
    bug report recommending multi-worker deployment testing — filed as
    `docs/bug-reports/BUG-013-stress-single-worker-latency.md`.
    The first Soak attempt failed 100% due to a test-setup mistake
    (`RATE_LIMIT_PER_MINUTE` not set on the app process), not a real app
    defect — confirmed by a clean rerun with the limit correctly set.)
19. Phase 9: CI/CD + reporting (done — split the original single CI workflow
    into three purpose-specific workflows: `pr-smoke.yml` (fast
    `@smoke`-tagged API + UI-chromium gate on PRs), `nightly-full.yml` (full
    functional + rate-limit suite on push/nightly/manual dispatch), and
    `perf.yml` (k6 smoke+load always, stress/spike weekly or on-demand,
    soak on-demand only; starts the app with `RATE_LIMIT_PER_MINUTE=10000`
    to match `docs/perf-results.md`; uploads a `perf-results` artifact).
    Added `docs/qa-summary-report.md` consolidating results from all phases
    as the "reporting" deliverable. Updated `.github/workflows/README.md`
    and the root `README.md` Status/CI-setup sections to match.)
20. Phase 9 follow-up: close gaps vs. the original plan's exact Phase 9
    spec (done — `nightly-full.yml` **shards** the functional suite
    across parallel matrix jobs (`api`, `ui-chromium`+`ui-firefox`,
    `ui-webkit`). Each shard uploads its raw `allure-results` as an
    artifact; a `publish-report` job downloads and merges all shards'
    results, generates one combined Allure report, and publishes it to the
    `gh-pages` branch via `peaceiris/actions-gh-pages` so the latest nightly
    report is always at a stable public URL (GitHub Pages must be enabled
    once in repo Settings). Added CI status badges for `pr-smoke.yml`,
    `nightly-full.yml`, and `perf.yml`, plus the Allure report link, to the
    root `README.md`. **Note:** badge/Pages URLs assume the QA repo is
    pushed as `KISHORE15404/shopease-qa-framework` — update them if the
    actual owner/repo differs.)
21. **[REMOVED]** ~~Phase 10: known-defect detection matrix~~ (originally
    toggled each of the 13 `BUG_FLAGS` one at a time via Python tooling
    under `utils/` and recorded results in `docs/detection-matrix.md`,
    reaching 13/13 flags detected. That tooling and its reports were later
    removed from the active codebase to keep the project scoped to
    Playwright API/UI + performance + CI/CD + Allure. The one concrete,
    still-active artifact from this phase is `tests/api/latency.spec.ts`
    (added to close the `slow_retrieval` detection gap), which remains part
    of the API suite and runs in the isolated `slow-retrieval-test` CI job:
    sends 30 in-scope questions (after one discarded warm-up call to absorb
    the app's one-time embedding-model cold-start latency) and asserts none
    of the `/chat` response `latency_ms` values exceed a 2000ms ceiling.
    Verified against a live local instance: passed cleanly on baseline
    (`BUG_FLAGS=""`, `RATE_LIMIT_PER_MINUTE=1000`, all 30 latencies
    ~40-55ms) and correctly failed with `BUG_FLAGS=slow_retrieval` (4 of 30
    latencies were 3.0-4.1s, matching the injected 3-8s delay).)
