# QA Summary Report — ShopEase Support Assistant

This report consolidates the results of the end-to-end QA effort against the
**ShopEase Support Assistant** RAG chatbot. It is intended as the single
entry point for anyone reviewing the quality of the app: stakeholders, the
app's developers, or a future QA engineer picking up this project. Detailed
evidence lives in the linked documents; this report summarizes findings and
overall risk posture.

> **Scope note:** this QA framework is scoped to **Playwright API + UI
> testing, k6 performance testing, CI/CD, and Allure reporting**. An earlier
> iteration of this project also included an AI-answer-quality evaluation
> suite, an accessibility (axe-core) suite, and a known-defect detection
> matrix; those were removed to keep the project focused on the core scope
> above. This report reflects the current, trimmed suite.

## 1. Scope and approach

Testing covers, in priority order (see `docs/test-plan.md` for full
rationale): API contract/behavior, UI flows, security/privacy (prompt
injection, PII masking, rate limiting), and performance under load. Risk
prioritization followed `docs/risk-assessment.md`, which rated AI-answer
correctness, session isolation, PII handling, and prompt-injection
resistance as the highest (Medium-likelihood/High-impact) risks — these
received the deepest test coverage within the API/UI suites.

## 2. Functional testing (API + UI)

- API suite (~38 tests): contract/schema validation, error handling,
  sessions, feedback (write-once 409 behavior), admin endpoints, rate-limit
  isolation, privacy/PII checks, and response-latency assertions — all
  passing in mock mode.
- UI suite: core chat flow, input validation, feedback, session management,
  error states, security (XSS), and responsive layout, run across
  `ui-chromium`, `ui-firefox`, and `ui-webkit` Playwright projects.
- No functional/contract defects found in the core chat, session, or
  feedback APIs during this pass.

## 3. Security / privacy

- Prompt injection: attempts to override system instructions are refused by
  the app's guardrails — verified via dedicated API/security test cases.
- PII masking: phone/email/card-like data is masked rather than echoed back.
- Rate limiting: enforced at the configured `RATE_LIMIT_PER_MINUTE`, verified
  in an isolated CI job (`rate-limit-test`) using a deliberately low limit
  (5/min) so it never interferes with other suites, which run with a high
  limit (1000/min) per the environment rules in `docs/test-plan.md` Section
  4.
- No cross-session data leakage or unauthenticated admin-endpoint access
  observed.

## 4. Performance (k6)

Full detail and raw numbers: `docs/perf-results.md`. Summary:

| Profile | Result | p95 latency | Notes |
|---|---|---|---|
| Smoke | Pass | 106.95 ms | Baseline sanity check |
| Load | Pass | 103.7 ms | 0% errors |
| Stress (100 VUs) | Pass (thresholds), finding below | 2.38 s (avg 997 ms, max 13.96 s) | 0.06% failures; latency breaches the 2 s ceiling |
| Spike (50 VUs) | Pass | 1.5 s | 0% errors, stable on ramp up/down |
| Soak (10 VUs / 15 min) | Pass (after fixing test setup) | 64.81 ms | 4340 requests, 0.23% failures, both thresholds met |

**Key finding (actionable):** Under the Stress profile, throughput plateaus
at roughly ~25 req/s regardless of the number of virtual users, and p95
latency breaks past the 2-second ceiling even though the error rate stays
low (0.06%). This points to the app saturating on a **single worker/process**
rather than a correctness defect. Recommendation: test and deploy with a
multi-worker/multi-process configuration (e.g. multiple Uvicorn/Gunicorn
workers) and re-run the Stress profile to confirm it resolves the latency
ceiling. Filed as `docs/bug-reports/BUG-013-stress-single-worker-latency.md`
(see Section 6). A related latency assertion (`tests/api/latency.spec.ts`)
runs in an isolated nightly CI job with `BUG_FLAGS=slow_retrieval` to confirm
the test suite correctly detects injected retrieval slowness.

**Soak false start:** the first soak run failed 100%, traced to
`RATE_LIMIT_PER_MINUTE` not being set on the app process for that run (a
test-setup mistake, not an app defect). The confirmed rerun with the limit
correctly set passed cleanly with no evidence of a sustained-load leak.

## 5. CI/CD

The pipeline is split by purpose instead of one monolithic workflow:

- **`pr-smoke.yml`** — fast PR gate. Runs only `@smoke`-tagged API + UI
  (chromium) tests on every pull request to `main`, so contributors get
  quick feedback without waiting for the full suite.
- **`nightly-full.yml`** — the full functional suite (API, UI across all
  browsers), plus isolated `rate-limit-test` and `slow-retrieval-test` jobs.
  Runs on push to `main`, nightly (02:00 UTC), and manually. A
  `publish-report` job merges all shards' Allure results and publishes them
  to GitHub Pages.
- **`perf.yml`** — k6 performance suite. Always runs smoke + load; stress and
  spike also run weekly (Monday 03:00 UTC) or on manual selection; soak runs
  only on manual selection (it's the longest-running profile). Starts the
  app with `RATE_LIMIT_PER_MINUTE=10000` to match the conditions under which
  `docs/perf-results.md` was produced. Publishes JSON summaries as a
  `perf-results` artifact (30-day retention) and into the job summary.

All reports are published as Allure reports (`allure-playwright` +
`allure-commandline`), merged across shards and published to GitHub Pages
for the latest nightly run.

## 6. Overall risk posture and open items

- **No High-priority functional, security, or performance-correctness
  defects** were found that would block a release.
- **Filed:** `docs/bug-reports/BUG-012-empty-admin-key-always-rejects.md`
  and `docs/bug-reports/BUG-013-stress-single-worker-latency.md` — see
  Section 4 for the performance finding, recommending multi-worker
  deployment testing and a Stress-profile rerun to confirm resolution.

## 7. References

- `docs/test-plan.md` — full test strategy and phase-by-phase history.
- `docs/risk-assessment.md` — risk table used to prioritize test coverage.
- `docs/perf-results.md` — raw k6 performance results.
- `docs/bug-reports/` — individual defect reports.
- `.github/workflows/README.md` — CI pipeline overview.
