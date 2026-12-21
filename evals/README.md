# Evals

1. `npm run dev` (keep it running)
2. In another terminal: `npm run eval` → table of pass/fail. `npm run eval:view` opens the results in the browser.

Needs `ANTHROPIC_API_KEY` in your shell for the `llm-rubric` grader. Point at another server with `EVAL_URL=https://…`.
Add a case for every behavior you don't like, then fix `src/lib/tutor-rules.js` or a `skills/*/SKILL.md` until all pass.
