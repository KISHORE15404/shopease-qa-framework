# ShopEase QA Framework

This is the dedicated quality-assurance / test-automation project for the
**ShopEase Support Assistant** app (located in the sibling folder
`../ShopEase Support Assistant`).

## System Under Test
The app being tested, **ShopEase Support Assistant**, is a RAG-based customer
support chatbot. Repo: https://github.com/KISHORE15404/shopease-support-assistant

This repo (`shopease-qa-framework`) is the primary portfolio piece — it
contains the test strategy, automation, AI-evaluation suite, bug reports, and
CI pipeline. The app repo is a companion reference so the test plan and
findings make sense in context.

## Purpose
This repo will hold:
- API tests
- UI tests (Playwright + TypeScript)
- AI-quality / accuracy checks
- Accessibility checks
- Security / rate-limit checks
- Performance checks
- Test plan, risk assessment, and test case documentation

## Status
Phases 1–7 complete: test plan, risk assessment, test cases, Playwright
scaffold, API suite, UI suite, AI-evaluation suite, and CI (GitHub Actions)
are all in place. See `docs/test-plan.md` for the full history and next
steps.

**One-time CI setup required:** the GitHub Actions workflow
(`.github/workflows/qa.yml`) clones the app-under-test from a Git URL at
runtime. Push `ShopEase Support Assistant` to its own GitHub repo, then set
the `APP_REPO_URL` repository variable (Settings → Secrets and variables →
Actions → Variables) to its clone URL. Until that's set, the CI workflow will
fail fast with a clear error message instead of silently skipping tests.

Update: the app repo is now live at
https://github.com/KISHORE15404/shopease-support-assistant, and the workflow
default already points to it — no repository variable needs to be set unless
you rename or move the app repo later.
