# 0005 · Learner memory: five layers, three operations, local-first

**Layers** (`src/lib/memory.js`)
1. Working: last 10 messages + a running summary of the chat (22 messages until the first summary).
2. Episodes: a summary of each chunk of a chat (concepts, where stuck, what worked), optional int8 vector. Recalled across chats.
3. Facts: typed (goal, level, misconception, struggle, interest, preference…), dated, with source. A new single-value fact (goal) closes the old one; misconceptions are closed when fixed. History is kept, never overwritten (idea from Graphiti/Zep).
4. Knowledge: concept level 0-5 + an FSRS card (ts-fsrs, day intervals, 90% retention). Duplicate concept ids are merged (`canonId`).
5. Procedural: teaching approaches that worked / failed.

**Operations** (idea from Hindsight: retain / recall / reflect)
- Retain: every turn, from the `update_state` tool (`levels`, `reviewed`, `passenger`, `remember`, `resolved`).
- Recall: before every turn — dated facts, this chat's summary, top-3 related past sessions (keywords; + vectors on a chat's first message when an embedding model is set), due FSRS reviews.
- Consolidate: every 8 student messages and when leaving a chat (switch, tab hidden): `task: memory` (quick model) writes an episode + new facts.

**Storage:** in the learner record (localStorage, mirrored to Supabase when configured). Episodes capped at 300, closed facts at 200.
**Why not mem0 / Hindsight / Graphiti now:** each needs its own server (Python, Neo4j or several containers); our scale is one learner. Revisit when Supabase is the main store: move episodes/facts to tables with pgvector, or run Hindsight (MIT, Postgres + pgvector only).
