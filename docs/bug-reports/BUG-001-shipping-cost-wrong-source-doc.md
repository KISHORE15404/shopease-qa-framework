# BUG-001: Shipping-cost query retrieves tracking.md instead of shipping.md

- **Severity:** Medium
- **Component:** Retrieval (`app/services/retrieval.py`)
- **Environment:** mock-mode (`LLM_PROVIDER=mock`), local Docker, `http://127.0.0.1:8000`

## Steps to Reproduce
1. Start the ShopEase Support Assistant container in mock mode.
2. POST to `/chat`:
   ```json
   {"message": "How much does express shipping cost and how long does it take after dispatch?"}
   ```

## Expected Result
Retrieval should return the `shipping.md` chunk (which contains express shipping charges/coverage) as the top/source document, since the question is primarily about shipping **cost**.

## Actual Result
The assistant retrieved only `tracking.md` (score 0.635) and answered with delivery-estimate content, explicitly deferring the cost question: *"See shipping.md for shipping charges and coverage"* — i.e. it cited the right doc in prose but never actually retrieved or used it.

## Evidence (response JSON)
```json
{
  "answer": "Order tracking\nDelivery estimate\nStandard delivery takes 3-5 business days after dispatch. Shipping business days are Monday-Friday, excluding public holidays. See shipping.md for shipping charges and coverage.",
  "sources": [
    {"doc": "tracking.md", "chunk_id": "df9144d60823bfade9183a9a8309966d", "score": 0.635251}
  ],
  "refused": false
}
```

## Notes / Suspected Root Cause
Query contains both "shipping" and dispatch/delivery-timing terms, and the retriever's top-k=1 similarity match favored `tracking.md` over `shipping.md`. Likely causes: (a) chunk granularity in `tracking.md` overlaps shipping terminology, or (b) `top_k` is too low to pull both candidate docs for the LLM to merge. Recommend increasing `top_k` for multi-intent queries and/or improving chunk boundaries in `kb/shipping.md` vs `kb/tracking.md`. Not a scoring/harness bug — this is a genuine product-level grounding gap, filed for the dev team.
