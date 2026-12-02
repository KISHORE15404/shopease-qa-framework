# CI workflows

Three GitHub Actions workflows, split by purpose (Phase 9):

- **`pr-smoke.yml`** — fast gate on every pull request to `main`. Runs only
  `@smoke`-tagged API + UI (chromium) tests so contributors get quick
  feedback. Uploads a `pr-smoke-playwright-report` artifact.
- **`nightly-full.yml`** — the full functional suite, **sharded across 3
  parallel jobs** instead of one serial job:
  1. `api`
  2. `ui-chromium` + `ui-firefox`
  3. `ui-webkit`

  Each shard uploads its raw Allure results as an artifact. A separate
  `rate-limit-test` job runs in isolation with a low `RATE_LIMIT_PER_MINUTE`,
  and a `slow-retrieval-test` job runs in isolation with `BUG_FLAGS=slow_retrieval`
  set on its own app instance.
  A final `publish-report` job downloads and merges all shards' Allure
  results, generates one combined report, uploads it as the `allure-report`
  artifact, and publishes it to the `gh-pages` branch via
  `peaceiris/actions-gh-pages`, so the latest nightly report is always
  available at a stable public URL (enable GitHub Pages once in repo
  Settings → Pages → Deploy from branch → `gh-pages`). Runs on push to
  `main`, nightly at 02:00 UTC, and on manual dispatch.
- **`perf.yml`** — k6 performance suite. Always runs smoke + load; stress and
  spike also run weekly (Monday 03:00 UTC) or when manually selected; soak
  runs only when manually selected (longest-running profile). Starts the app
  with `RATE_LIMIT_PER_MINUTE=10000` to match `docs/perf-results.md`.
  Uploads JSON summaries as a `perf-results` artifact.

All three workflows clone the app-under-test from `APP_REPO_URL`
(repository variable, defaults to
https://github.com/KISHORE15404/shopease-support-assistant.git) and start it
via `docker compose` before running tests.

README badges for all three workflows, plus the live Allure report link,
are in the root `README.md`.

See `docs/qa-summary-report.md` for a consolidated view of what these
pipelines have found across all QA phases.
