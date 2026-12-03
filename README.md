# ShopEase QA Framework

[![PR Smoke](https://github.com/KISHORE15404/shopease-qa-framework/actions/workflows/pr-smoke.yml/badge.svg)](https://github.com/KISHORE15404/shopease-qa-framework/actions/workflows/pr-smoke.yml)
[![Nightly Full](https://github.com/KISHORE15404/shopease-qa-framework/actions/workflows/nightly-full.yml/badge.svg)](https://github.com/KISHORE15404/shopease-qa-framework/actions/workflows/nightly-full.yml)
[![Performance (k6)](https://github.com/KISHORE15404/shopease-qa-framework/actions/workflows/perf.yml/badge.svg)](https://github.com/KISHORE15404/shopease-qa-framework/actions/workflows/perf.yml)

> **Note:** badge/report links above assume this repo is pushed to GitHub as
> `KISHORE15404/shopease-qa-framework`. If you push it under a different
> owner or repo name, update the URLs above (and the Allure report link
> below) to match.

This is the dedicated quality-assurance / test-automation project for the
**ShopEase Support Assistant** app (located in the sibling folder
`../ShopEase Support Assistant`).

## System Under Test
The app being tested, **ShopEase Support Assistant**, is a RAG-based customer
support chatbot. Repo: https://github.com/KISHORE15404/shopease-support-assistant

This repo (`shopease-qa-framework`) is the primary portfolio piece — it
contains the test strategy, automation (Playwright API + UI, k6 performance),
bug reports, and CI pipeline. The app repo is a companion reference so the test plan and
findings make sense in context.

## Purpose
This repo will hold:
- API tests
- UI tests (Playwright + TypeScript)
- Security / rate-limit checks
- Performance checks
- Test plan, risk assessment, and test case documentation

## Status
Test plan, risk assessment, test cases, Playwright
scaffold, API suite, UI suite, k6
performance suite (all 5 profiles run with final results), and a
purpose-split CI pipeline (`pr-smoke.yml`, `nightly-full.yml`, `perf.yml`)
with a consolidated `docs/qa-summary-report.md` are all in place. See
`docs/test-plan.md` for the full history and next steps, and
`docs/qa-summary-report.md` for the overall findings summary.

**Latest nightly Allure report:** published automatically by
`nightly-full.yml` to GitHub Pages at
https://kishore15404.github.io/shopease-qa-framework/ (merges results from
all 3 sharded test jobs: API, UI-chromium+firefox, UI-webkit).
GitHub Pages must be enabled once for this repo (Settings → Pages → Source:
Deploy from a branch → `gh-pages` branch), after the first successful
`nightly-full.yml` run creates that branch.

**One-time CI setup required:** the GitHub Actions workflows
(`.github/workflows/pr-smoke.yml`, `nightly-full.yml`, `perf.yml`) each
clone the app-under-test from a Git URL at runtime. Push
`ShopEase Support Assistant` to its own GitHub repo, then set the
`APP_REPO_URL` repository variable (Settings → Secrets and variables →
Actions → Variables) to its clone URL. Until that's set, each workflow will
fail fast with a clear error message instead of silently skipping tests.

Update: the app repo is now live at
https://github.com/KISHORE15404/shopease-support-assistant, and the workflow
default already points to it — no repository variable needs to be set unless
you rename or move the app repo later.

<!-- ci-verify: pr-smoke workflow validation -->
