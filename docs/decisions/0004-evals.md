# 0004 · Evals with promptfoo

**Decision:** `evals/promptfooconfig.yaml` runs real conversations through `/api/tutor` (same rules, tools and model settings as the app). Deterministic checks in JS; judgment checks with `llm-rubric`.
**Why:** every rule fix so far broke another behavior (first question, unasked definitions, verbosity). Evals turn those complaints into regressions we can catch.
**Rule:** a new complaint → a new test case first.
