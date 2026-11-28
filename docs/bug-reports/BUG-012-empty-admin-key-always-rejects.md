# Bug Report

- **ID:** BUG-012
- **Title:** `ADMIN_KEY` is empty by default, causing admin endpoints to always reject every request regardless of the key supplied
- **Severity:** Medium
- **Component:** API (Admin endpoints / Guardrails-adjacent configuration)
- **Environment:** mock-mode (`LLM_PROVIDER=mock`), local Docker / CI, `http://127.0.0.1:8000`

## Steps to Reproduce
1. Start the app with its current default configuration (`.env` has `ADMIN_KEY` unset/empty).
2. Send `POST /admin/reingest` with no `X-API-Key` header.
3. Send `POST /admin/reingest` with an incorrect `X-API-Key` header (e.g. `wrong-key-12345`).
4. Send `POST /admin/reingest` with an empty-string `X-API-Key` header.
5. Send `POST /admin/reingest` with what *should* be the correct `X-API-Key` (i.e. the value of the app's own `ADMIN_KEY` env var).

## Request Payload
`POST /admin/reingest` with varying `X-API-Key` header values as above; no body required.

## Expected Result
- Requests without a key, with a wrong key, or with an empty key should return `401 Unauthorized` (this part works correctly).
- A request presenting the **correct** `X-API-Key` (matching the app's configured `ADMIN_KEY`) should return `200 OK` and actually trigger re-ingestion.

## Actual Result
Because `ADMIN_KEY` is empty by default in the current environment, the app's auth check (`if not expected: reject`) causes **every** request to be rejected with `401`, including one that supplies the app's own (empty) key. There is no way to successfully authenticate as admin until an operator manually sets a non-empty `ADMIN_KEY`. Functionally this looks identical to "auth is working" (401 for bad keys), but it is actually "auth can never succeed" — a silent misconfiguration rather than an intentional lockout.

QA impact: `tests/api/admin.spec.ts` has the positive case
("POST /admin/reingest with the correct X-API-Key returns 200") marked with
a hardcoded `test.skip(...)` because there is currently no way to configure
and test the success path. The three negative cases (no key / wrong key /
empty key all → 401) pass and are not affected.

## Evidence (response JSON)
All of the following currently return `401 Unauthorized` regardless of the header sent, because `expected` (the app's `ADMIN_KEY`) evaluates as falsy:
- No `X-API-Key` header → `401`
- `X-API-Key: wrong-key-12345` → `401`
- `X-API-Key: ""` (empty string) → `401`
- `X-API-Key: <value of process.env.ADMIN_KEY>` (currently also empty) → `401` (cannot be exercised as a true positive case)

## Notes / Suspected Root Cause
The admin-auth check appears to short-circuit to "reject" whenever the configured `ADMIN_KEY` itself is falsy/empty, rather than treating an unset `ADMIN_KEY` as a startup misconfiguration (e.g. failing fast at boot, or logging a loud warning). This masks the distinction between "auth correctly rejecting a bad credential" and "auth can never be satisfied because no credential was ever configured."

**Suggested fix (dev-side):** at startup, if `ADMIN_KEY` is unset/empty, either (a) refuse to start in non-dev environments, or (b) emit a clear warning/log line stating admin endpoints are effectively disabled, so this isn't silently indistinguishable from normal auth rejection.

**QA follow-up (already in place):** once the app sets a real `ADMIN_KEY` (and the QA `.env` is updated to match), unskip the positive test in `tests/api/admin.spec.ts` ("POST /admin/reingest with the correct X-API-Key returns 200") to close the coverage gap.
