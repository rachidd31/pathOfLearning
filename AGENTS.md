# AGENTS.md — Concept Surgeon (Uₙ₊₁ learning lab)

Instructions for any coding agent (Claude Code, Codex, Cursor…) working in this repo.

## What this is
A tutor that drives a student from where they are (pickup) to a concept (destination) by the shortest honest route.
Next.js 16 · React 19 · AI SDK 7 · assistant-ui (chat shell) · Tailwind 4 · shadcn/ui (Base UI) · Supabase (optional).

## Map
- `src/components/ConceptSurgeon.jsx` — the app: sessions, tabs, map, talents, prompt building.
- `src/lib/tutor-rules.js` — **the tutor's rulebook** (RULES) + `STATE_SCHEMA`. Shared with the evals.
- `src/app/api/tutor/route.ts` — streams the reply; state comes from the `update_state` tool; `load_skill`, `webSearch` tools.
- `skills/*/SKILL.md` — teaching skills (Agent Skills format). Name + description always visible to the tutor; body loaded on demand.
- `src/lib/config.ts`, `models.ts` — providers, tiers, task → model. Keys live server-side in `.data/config.json` (gitignored) or env.
- `src/lib/talents.js` — the 51 talent techniques (see decision 0006).
- `src/lib/memory.js` — learner memory: facts, episodes, FSRS cards, recall, consolidation (see decision 0005).
- `src/components/atlas/` — concept maps: `ZoomStage` (pan/zoom for all 2D maps), `Atlas2D`, `Atlas3D` (glTF models in `public/models`). Asset licenses: `docs/ASSETS.md`.
- `src/components/learn-menu.jsx` — right-click menu for learning content (tag elements with `data-learn-term` / `data-learn-kind` / `data-learn-detail`; messages with `data-learn-message`), the Saved store (`cs.saved`) and the Saved page.
- `src/components/review.jsx` — Review page: due FSRS cards one by one (`record.reviewLog` keeps the history) and progress stats.
- `src/lib/demo/` — demo tutor for the 5 welcome examples: used only when the model call fails (no API key). Same reply/@@STATE/JSON shapes as the real tutor.
- `src/components/composer-extras.jsx` + `src/lib/deadline.js` — composer + menu (files, time to goal, answer style, lenses), deadline chip, per-thread model picker (`session.model` → `/api/tutor` `model`), deadline → tutor context (TRIAGE / CRAM-SMART / SPRINT / BUILD / DEEP).
- `src/lib/rich.ts` + `src/components/rich-text.tsx` — tutor text rendering; learning highlights {{c:}} core / {{t:}} term / {{x:}} trap, max 6 per reply, toggle `settings.highlight`, click → learning menu.
- `src/lib/tool-fit.js` — concept kinds (card field `kinds`, else guessed from the field) and which lenses fit them; misfits go under "More" in menus and are not suggested to the tutor.
- `src/lib/themes.js` + `src/components/settings-appearance.jsx` — neo-brutalist colour themes (accent / second / background / sidebar as CSS vars `--cs-*`; Tailwind yellow/blue scales map onto them) and the clickable Appearance preview (also holds the reply settings: length, highlights, choice buttons).
- `src/components/artifacts.jsx` — maps and lenses are artifacts: a card in the chat (`role: artifact` messages) + a resizable / full-width canvas on the right (per-thread list = the old tabs). Talents open from the sidebar as a canvas tab.
- `src/components/settings*.jsx` — Profile & Settings window.
- `evals/` — promptfoo checks of tutor behavior.
- `docs/decisions/` — why things are the way they are. Read before changing architecture.

## Rules
1. **Investigate before modifying.** Read the file and the related decision record first.
2. **Change tutor behavior only in `tutor-rules.js` or a SKILL.md**, then run `npm run eval`. A behavior fix that breaks another eval is not a fix.
3. Every new behavior complaint becomes an eval case in `evals/promptfooconfig.yaml` before the fix.
4. Keep the student UI calm: no new always-visible buttons, menus or settings unless asked. Neo-brutalist look (black 2px borders, hard shadows, #FACC15 / #2563EB, mono uppercase labels).
5. Never send API keys to the browser. Never commit `.env*` or `.data/`.
6. Prefer existing libraries (AI SDK, assistant-ui, shadcn) over custom code. No LangChain, no microservices.
7. Verify before claiming done: `npx next build` passes, and the changed flow was clicked through in a browser.
8. Short answers to the owner. No fluff.

## Commands
- `npm run dev` · `npx next build` · `npm run eval` (needs dev server + ANTHROPIC_API_KEY) · `npm run eval:view`

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
- Plugins: `src/plugins/index.js` lists them (sidebar → Plugins). Each plugin has its own root layout in a route group (`src/app/(<id>)/`), so its CSS never mixes with the main app (main app lives in `src/app/(main)/`). Med Mnemonic: pages `src/app/(mnemonic)/mnemonic/*`, API `src/app/api/mnemonic/*`, code `src/plugins/mnemonic/*`, Prisma schema `src/plugins/mnemonic/prisma/schema.prisma` (Rust-free client + libsql), DB `.data/mnemonic.db`.
- Home: `/` = `src/components/home/Home.jsx` (3D scroll story from ThePlaform + "pick your path" cards). The workspace is at `/app` (`?q=` starts a thread with that question, `?open=talents`).
- Memory workspace (Mnemonic plugin): no school hierarchy in the UI. A deck = an `Element` (`lib/decks.ts`, `/api/mnemonic/decks`). The main app sends cards with `POST /api/mnemonic/memorize` (right-click → Memorize, Saved → 🧠, the 🧠 under answers).
- Learning loop (`src/lib/learn-loop.js`, `src/components/probe-card.jsx`): teaching turn (talents_used + route concept) → logged event → quick check (multiple choice, transfer question) → graded (correct, time, confidence) + 👍/👎 (`feel`) + confusion on the next message or stuck (`clear`) → credited per technique (`record.talentStats[id].feel/clear/now/later`, score = .1 feel + .2 clear + .3 now + .4 later, `record.techStats["id|kind|now"]`) + FSRS card; later reviews credit `later`. Tutor context gets `loopContext`. Setting `checks`.
- Memory workspace control (`src/plugins/mnemonic/lib/workspace.ts`, `/api/mnemonic/workspace`, tutor tool `memory_workspace` in `src/plugins/tools.ts`): nested folders (Element.parentId), QCM/cards, games registry (`Game`: built-in routes + custom sandboxed HTML at `/mnemonic/play/[slug]`, postMessage contract cs-init/cs-answer/cs-done), `Revision` keeps every update/delete → `history` / `restore`. After a schema change run `npx prisma generate`.
- Cards (`src/lib/cards.js`, `src/components/cards-panel.jsx`, canvas tab `cards`): drafts per session (`session.cards`) from 🧠 / right-click Memorize / "wrap up …" in the chat / Wrap up button → edit, rephrase, image/audio, then `add_questions` to the memory workspace (Question.hint, cardType, media, source).
- Course packs: `src/lib/course.js` (pdf.js text layer; scanned pages → images → chat model transcribes; extraction → outline/definitions/keyIdeas/MCQs + answer key; files + page text in IndexedDB) and `src/components/course-panel.jsx` (chat card, Course tab, page viewer). Tutor context gets the outline + matching pages and cites [p.N] / [dN p.N]; `.cs-cite` chips open the page. `/api/tutor/json` accepts `images` + `maxTokens`.
- Figures: `[fig p.N]` in a tutor answer → `FigureView` (course-panel.jsx): `pageFigure` in course.js renders the page, asks the model once for the figure box + part points (0–1000), crops, draws labels/arrows in SVG, caches in IndexedDB (`fig:<doc>:<page>`). Figure pages are detected at reading time (pdf.js image ops; scanned pages via the transcription prompt). Page viewer has a Figure button.
- Concept cards are built in context: `openFromTerm` passes `termContext` (course title/kind, thread topic, the sentence where the word appeared) and the id includes the field (`slug(term + course)`), so the same word in another field is another concept. `generateConcept` adds the matching course pages; the card keeps `context`, which the lens and roadmap prompts reuse.
- Tutor class: `src/lib/professions.js` (38 professions in 11 domains: voice, moves, examples, patterns; `autoProfession` picks one from the course kind / concept field; `roleContext` writes TUTOR ROLE + LEARNER BACKGROUND + BRIDGE). Picker in `src/components/tutor-role.jsx`, opened from the talent tree's core, the talent header chip, or the composer + menu. `session.tutorRole` ('auto' or an id) is per chat; `settings.background`, `backgroundNote` and `bridge` apply everywhere. `useSettings` setter also accepts a function.
- Skills & plugins: `src/lib/extensions.ts` (registry of /skills SKILL.md + plugins manim/memory/search; on/off in `.data/extensions.json`; Python/Manim/LaTeX detection; pip install job). `/api/extensions` (GET list; POST enable/disable/install/status/recheck). UI `src/components/extensions.jsx`: panel (+ → Skills & plugins) and `SlashMenu` (ComposerTop slot in thread.aui.tsx). A message starting with `/name` forces that skill/plugin (parsed in /api/tutor). Manim: `src/plugins/manim.ts` (tool `manim_animation`, code guard allowing only manim/numpy/math/random, renders `python -m manim render -ql` into `.data/manim/<id>`), video at `/api/manim/[id]`, shown in chat by `[manim:<id>]`.
- Manim renders run in the background (`startManim` → job; status at `/api/manim/<id>?status=1`, code at `?code=1`, POST = fix and retry). A failed render is sent back to the model to fix, up to 3 tries. Chat card `ManimCard` (progress bar) + canvas tab `video` (`VideoPanel`, conceptId `manim:<id>`), which opens by itself when the render is done. Install button: Windows installs Python via winget if it is missing, then pip install manim; 'Add formulas' installs MiKTeX (winget) and sets packages to auto-install. `setup-manim.cmd` does the same by hand. The module-level `tutor` is re-created on hot reload.
- Interactive widgets: `src/plugins/widgets.ts` (tools `interactive_widget` (one HTML page) and `manim_web` (body of async (M, container, ui, W, H, FIT))), stored in `.data/widgets/<id>/v<n>.txt`, served sandboxed with a CSP by `/api/widgets/[id]` (?meta, ?code; POST = model fix → new version). manim-web 0.42 (MIT) is vendored in `public/vendor/manim-web/` (the browser bundle and its chunks; CORS for /vendor in next.config.ts). The wrapper subclasses Scene to keep updaters running (`wait(1e9)`) so sliders and dragged points redraw live. Chat marker `[widget:<id>]` → `WidgetCard`; canvas tab `widget` → `WidgetPanel` (iframe sandbox=allow-scripts; errors arrive by postMessage, auto-fixed up to 2 times). Open listeners in ConceptSurgeon are bound once (via a ref) so a card opening during a re-render is not missed.
- Interactive lessons (Brilliant-style): `src/components/explorable/`. `kit.jsx` holds the shared look and motion, a safe math evaluator (`compile`) and a seeded random; widgets: NeuralNet (forward-pass animation, training with backprop and a loss curve), FunctionPlot (params, draggable tangent, shaded area), Vectors, Probability, ArraySort, GraphPath. Each widget reports state via onState. `LessonPlayer.jsx` runs one idea per screen, with choice and goal asks (check {key, op, value}), feedback motion (.cs-pop / .cs-shake in globals.css), reveal → widget run, and a score that ends as a note in the chat. The tutor tool `explorable` (`src/plugins/explorable.ts`, its guide lists every widget's spec and state keys) writes lesson JSON to `.data/explorables/<id>.json`; GET `/api/explorables/[id]`; marker `[explore:<id>]` → ExploreCard; canvas tab `explore`; `/explore`.
- Handwritten notes: `src/components/notes/NotePage.jsx` (paper styles, Caveat/Patrick Hand fonts, inline marks ==hl== __ul__ ((circle)) [[box]] ~~x~~ **b** {red|…} $math$ drawn with rough-notation, blocks heading/text/bullets/box/mnemonic/table(RoughGrid)/flow(RoughArrow)/compare/sticky/formula/divider/figure, block-by-block writing reveal, pen layer with perfect-freehand (strokes normalized to page width), `noteCards`). `NotesCard.jsx`: chat card + NotesPanel (paper, replay, pens, eraser, undo, PDF, cards → event cs-notes-cards). The tutor tool `handwritten_notes` (`src/plugins/notes.ts`, NOTES_GUIDE) saves to `.data/notes/<id>.json`; GET/POST `/api/notes/[id]` (POST saves strokes/paper); print page `/notes/[id]?print=1`; marker `[notes:<id>]`; canvas tab `notes`; `/notes`. No floats in notes (a float pushed tables down).
- Note illustrations: `src/lib/illustrations.ts` finds CC artwork (Servier Medical Art, then Wikimedia Commons), caches it in `.data/stickers/`, and the vision model places label points once (`/api/illustrations/locate`). Note blocks diagram/hub/strip/sticker take an `image` query (resolved in `saveNote`), render in `notes/Illustrated.jsx`, credits go in the note footer.
- No right-click menu and no canvas +: lenses and actions are "/" commands (`setLocalCommands` in extensions.jsx, registered in ConceptSurgeon: /map, one per lens, /save). They run in the app, not the tutor. A click on a highlighted term opens the / list for that term (`slashForTerm`).
- Side chat (incognito): `aside-chat.jsx`, canvas tab 'aside', opened by /aside or + menu. Messages live in memory only (state in ConceptSurgeon, tab filtered out of cs.tabs); /api/tutor with `aside:true` adds no lesson context, no update_state, no memory tools.
