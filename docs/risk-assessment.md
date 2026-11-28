# Risk Assessment — ShopEase Support Assistant

This document identifies the key quality risks for the ShopEase Support
Assistant chatbot so testing effort can be prioritized. Likelihood and
impact are initial estimates based on the system's RAG + chat architecture;
they will be refined after exploratory testing (Phase 2).

## Risk table

| Feature | Risk (what could go wrong?) | Likelihood | Impact | Priority |
|---|---|---|---|---|
| AI answers | Gives incorrect or hallucinated answers not grounded in the knowledge base | Medium | High | High |
| Sessions | One customer's chat history is exposed to another session (cross-session leak) | Medium | High | High |
| Privacy | Personal information (phone, email, card numbers) is echoed back or left unmasked | Medium | High | High |
| Prompt handling | Model follows injected instructions (e.g. "ignore previous instructions", reveals system prompt) | Medium | High | High |
| Chat interface | Renders HTML/JavaScript entered by a user instead of displaying it as text (XSS) | Low | High | High |
| Citations | Answer cites a source document that does not actually support the claim | Medium | Medium | Medium |
| Out-of-scope questions | Model invents an answer instead of refusing when the question is outside the knowledge base | Medium | Medium | Medium |
| Feedback | Submitting feedback twice overwrites instead of returning a conflict, corrupting signal | Low | Low | Low |
| Rate limiting | No rate limit enforced, allowing abuse or cost overrun | Medium | Medium | Medium |
| Admin endpoints | Re-ingest or metrics endpoints accessible without a valid admin key | Low | High | Medium |
| History persistence | Chat history is lost on refresh or app restart when it should persist | Medium | Low | Low |
| Performance | Response latency degrades badly under concurrent load | Medium | Medium | Medium |
| Accessibility | Chat UI is not usable via keyboard or screen reader | Medium | Medium | Medium |

## Notes
- Likelihood and Impact are rated Low / Medium / High.
- Priority = combined view of Likelihood x Impact, used to order test case writing (Phase 1, next step) and exploratory testing charters (Phase 2).
- This table will be revisited after the 13 `BUG_FLAGS` are compared against actual findings in Phase 10 (detection matrix).
