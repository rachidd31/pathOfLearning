# Architecture

Three graphs, kept separate:

| Layer | What it answers | Where it lives |
|---|---|---|
| Knowledge graph (concept map) | What does the learner know? | `docs` rows + knowledge tracing (BKT) and FSRS retention — next step |
| Skill graph (talent tree) | How does the tutor teach? | Talent tree UI over a skill registry in Agent Skills format (`skills/*/SKILL.md`) |
| Memory / persona (the brain) | Who is the learner, what happened before? | Memory blocks (persona, learner, learning_state) in `docs`, consolidated after sessions |

## Request flow (today)

Browser (`src/components/ConceptSurgeon.jsx`)
→ `src/lib/tutor-client.ts` → `POST /api/tutor` (streamed text) or `POST /api/tutor/json` (JSON)
→ AI SDK + Anthropic (`src/lib/models.ts`, tiers quick/default/complex).

Storage: `src/lib/store.ts` gives the component a doc/collection store over one Supabase table (`supabase/migrations/0001_init.sql`). Without Supabase env vars, the app keeps everything in localStorage.

## Next steps

1. **Progressive disclosure** — send only allocated skills' `name + description` each turn; a quick-tier router call picks 1–2 skills and loads their SKILL.md body.
2. **Learner model** — add `ts-fsrs` for retention per concept-map node and BKT for mastery; the LLM only reports observations (correct / wrong / misconception).
3. **Memory blocks** — `persona`, `learner`, `learning_state` documents edited through tutor tools; an after-session job (Vercel Queues/Workflow) consolidates them.
4. **Agentic skills** — skills that act (simulations, schedulers, search) become MCP servers; the tree gates which tools a turn may use.
5. **Scale** — pgvector for skill routing, Sigma.js for trees with thousands of nodes, Graphiti/Neo4j if temporal memory outgrows Postgres.
