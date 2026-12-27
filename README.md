<div align="center">

<img src="public/brand/logo.png" alt="Path of Learning" width="300">

### The open-source AI tutor that **shows** you, instead of only telling you.

Videos · live simulations · interactive lessons · hand-drawn notes · spaced repetition<br>
in one chat, with the model of your choice, on your own computer.

[![License: MIT](https://img.shields.io/badge/license-MIT-black?style=flat-square)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-FACC15?style=flat-square)](#-contributing)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![Bring your own model](https://img.shields.io/badge/models-bring_your_own-2563EB?style=flat-square)](#models)
[![Self-hosted](https://img.shields.io/badge/data-stays_local-16A34A?style=flat-square)](#-privacy)

[**Quick start**](#-quick-start) · [**Philosophy**](#-philosophy) · [**Features**](#-features) · [**Architecture**](#-architecture) · [**Contribute**](#-contributing) · [**Roadmap**](#-roadmap)

<img src="docs/media/demo.gif" alt="Path of Learning demo" width="900">

</div>

---

## 🧭 Philosophy

Most AI tools answer questions. **Path of Learning tries to make things click.**

One rule drives the whole project:

> **Maximum understanding, minimum complexity.** Remove everything unnecessary. Keep everything essential.

### 1. Learning is a path, not a search

You name a destination, a concept you want to understand. The tutor finds where you are, what is missing, and walks you there **one idea at a time**: the shortest honest route.

```mermaid
flowchart TD
    A(["🎯 Destination<br/>a concept"]) --> B["📍 Where are you?<br/>goal · level · background"]
    B --> C["🔍 Find the gap<br/>missing prerequisites"]
    C --> D["💡 One idea<br/>gist, plain words"]
    D --> E["👀 See it<br/>the right format"]
    E --> F["✋ Do it<br/>predict · try · explain back"]
    F --> G{"✅ Understood?"}
    G -- "no: repair the weak point" --> D
    G -- yes --> H["🧠 Remember<br/>cards · spaced review"]
    H --> I(["🏁 Next stop"])
    I -.-> C
```

### 2. Every concept deserves its own format

A derivative wants an animation. Anatomy wants a labelled drawing. A neural network wants you to drag the weights. Drug classes want a table and a mnemonic. **The tutor picks the format; you can always ask for another one.**

```mermaid
mindmap
  root((One concept))
    See it
      🎬 Manim video
      ✍️ Illustrated notes
      🗺️ Concept map
    Touch it
      🕹️ Live widget
      🧩 Interactive lesson
    Say it differently
      👶 ELI5
      📜 History
      🔁 Analogies
      📖 Story
    Keep it
      🃏 Cards
      🎮 Memory games
      🔁 Spaced review
```

### 3. Learn through what you already know

A doctor learning programming should hear about **diagnosis and differential**, not about generic "boxes and arrows". You pick **who teaches you** and **who you are**, and the tutor builds analogies across the two fields.

```mermaid
flowchart LR
    P["🧑‍⚕️ Who you are<br/>Physician"] -- "your mental models" --> X{{"🌉 Bridge<br/>analogies · transfer"}}
    T["👩‍🏫 Who teaches you<br/>Software engineer"] -- "the new field" --> X
    X --> R["'A unit test is a<br/>diagnostic test for code'"]
```

### 4. You choose how you are taught

Teaching techniques (Feynman, Socratic, spaced repetition, verify understanding…) are **talents in a skill tree**. Build your own style like a game character. Each talent is a plain `SKILL.md` file anyone can write.

### 5. Your learning belongs to you

Bring any model. Keys stay on your server. Progress stays on your machine. Need a quick question outside the lesson? Open an **incognito side chat** and nothing is saved.

---

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### ✍️ Handwritten notes
`/notes` writes Notability-style pages: paper, ink, highlights, boxes, mnemonics, tables, flowcharts, post-its. Anatomy notes pull **real CC-licensed medical illustrations** with arrows to each structure. Draw on them, print to PDF, turn boxes into cards.

</td>
<td width="50%"><img src="docs/media/notes.png" alt="Handwritten notes"></td>
</tr>
<tr>
<td><img src="docs/media/lesson.png" alt="Interactive lesson"></td>
<td valign="top">

### 🧩 Interactive lessons
`/explore` builds Brilliant-style lessons: **predict first**, then try, then get feedback. Built-in widgets: neural networks (forward pass + training), function plots, vectors, probability, sorting, graph paths.

</td>
</tr>
<tr>
<td valign="top">

### 🕹️ Live simulations
`/widget` and `/manim-web` generate simulations you can **drag and slide**, running sandboxed in the browser. If one breaks, it fixes itself.

</td>
<td><img src="docs/media/widget.png" alt="Live widget"></td>
</tr>
<tr>
<td><img src="docs/media/manim.png" alt="Manim video"></td>
<td valign="top">

### 🎬 3Blue1Brown-style videos
`/manim` writes and renders a real [Manim](https://www.manim.community) animation on your computer, with a progress bar. If a render fails, it is fixed and retried automatically.

</td>
</tr>
<tr>
<td valign="top">

### 🧑‍⚕️ Tutor roles & profession bridge
38 professions in 11 domains. Pick who teaches you and who you are; the tutor speaks that field's language and bridges between the two.

</td>
<td><img src="docs/media/tutor-roles.png" alt="Tutor roles"></td>
</tr>
<tr>
<td><img src="docs/media/slash-commands.png" alt="Slash commands"></td>
<td valign="top">

### ⌨️ Everything is a `/` command
Lenses (`/map`, `/eli5`, `/history`, `/analogies`…), plugins (`/notes`, `/manim`, `/explore`…), skills (`/feynman`, `/socratic`, `/lase9`…) and actions (`/save`, `/aside`). Click any highlighted word in an answer to open the menu for it.

</td>
</tr>
<tr>
<td valign="top">

### 🌳 Talent tree
Choose and combine teaching techniques. Your abilities grow from what you actually prove in the chat.

</td>
<td><img src="docs/media/talents.png" alt="Talent tree"></td>
</tr>
</table>

**And also:**

| | |
|---|---|
| 📚 **Learn from your documents** | Drop PDFs or scans: outline, definitions, key ideas, MCQs with the answer key, page citations, and labelled figures cropped from your pages |
| 🗺️ **Concept maps** | Roadmap-style maps of a topic in many formats, aware of your course context |
| 🧠 **Memory** | Cards, QCM, review queue, Med Mnemonic memory games |
| 🕶️ **Side chat** | `/aside`: an incognito chat in the canvas, with no lesson context and nothing saved |
| ⚡ **`/lase9`** | Zero-verbosity mode: the smallest possible answer, key words in bold |
| 🔎 **Web search** | `/search` with Tavily, Brave or Exa |

---

## 🚀 Quick start

Requirements: **Node.js 20+** and one model provider (cloud API key or local Ollama).

```bash
git clone https://github.com/rachidd31/pathOfLearning.git
cd pathOfLearning
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000/app** → **Settings → Models & services** → add a provider. That's it.

<img src="docs/media/home.png" alt="Home page" width="100%">

### Models

| Provider | Notes |
|---|---|
| Anthropic · OpenAI · Google Gemini | Paste a key in Settings or `.env.local` |
| OpenRouter · Vercel AI Gateway | Hundreds of models with one key |
| Ollama | Fully local, no key |
| Any OpenAI-compatible endpoint | For example a CLIProxyAPI that serves Gemini or Kimi |

Reading scans, labelling figures and placing illustration arrows need a model that can see images.

### Optional extras

| Extra | Unlocks | Install |
|---|---|---|
| **Manim + LaTeX** | `/manim` videos with formulas | Windows: `setup-manim.cmd` or **Skills & plugins → Install**. Mac/Linux: `pip install manim` + a TeX distribution |
| **Web search** | `/search` | Add a Tavily, Brave or Exa key in Settings |
| **Supabase** | Sync progress to an account | [See below](#supabase-optional) |

---

### Online demo

To host a public demo where visitors bring their own API key, see [docs/DEMO.md](docs/DEMO.md).

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph B["🖥️ Browser"]
        direction TB
        Chat["💬 Chat<br/>/ commands"]
        Canvas["🗂️ Canvas tabs<br/>maps · lenses · videos<br/>widgets · lessons · notes"]
        Local[("💾 localStorage<br/>threads · cards · progress")]
    end
    subgraph S["⚙️ Your server"]
        direction TB
        API["/api/tutor<br/>stream + tools"]
        Tools["🧰 Tools<br/>notes · lessons · widgets<br/>manim · search · memory"]
        Skills[["📄 skills/*/SKILL.md"]]
        Files[(".data/<br/>media · config")]
    end
    Models{{"🤖 Any model<br/>cloud or local"}}
    Ext["🎬 Manim render<br/>🖼️ free medical art"]

    Chat --> API --> Models
    API --> Tools
    Tools --> Skills
    Tools --> Ext
    Tools --> Files --> Canvas
    Chat <--> Local
```

### What happens on one message

```mermaid
sequenceDiagram
    actor S as Student
    participant C as Chat
    participant T as /api/tutor
    participant M as Model
    participant P as Plugin tool
    participant V as Canvas

    S->>C: "/notes heart anatomy"
    C->>T: messages + learner context
    T->>M: rules + skills + tools
    M->>P: handwritten_notes(note)
    P->>P: find illustrations · place labels · save
    P-->>M: [notes:id]
    M->>T: short reply + update_state
    T-->>C: streamed text
    C->>V: card opens the notes tab
    V-->>S: page is "written" by hand
```

**Design rules**
- 🔐 **API keys never reach the browser.** Every model call goes through the server.
- 🧱 **Generated code is sandboxed**: widgets run in `iframe sandbox="allow-scripts"` with a strict CSP; Manim code passes a guard before rendering.
- 🧩 **Plugins are tools, skills are Markdown.** Adding either doesn't touch the core.
- 📐 Decisions are written down: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/decisions/`](docs/decisions).

---

## 🗂️ Project layout

```
skills/                      teaching skills: one folder, one SKILL.md
src/app/api/tutor/           tutor route: tools, / commands, side chat
src/plugins/                 server tools: manim · widgets · explorable · notes · memory
src/components/
  ConceptSurgeon.jsx         main app: chat + canvas (to be split, help wanted)
  explorable/                lesson player + widgets (kit.jsx = shared parts)
  notes/                     handwritten notes, illustrations, pen layer
  assistant-ui/              chat UI
src/lib/                     models · config · course packs · illustrations · professions · markdown
evals/                       promptfoo evals for tutor behaviour
docs/                        architecture, decisions, media
```

---

## 🤝 Contributing

**You don't need to be an AI expert.** Teachers, students, designers and doctors are as welcome as developers: most of this project is teaching ideas made concrete.

```mermaid
flowchart LR
    A["🟢 Write a skill<br/>5 min · Markdown"] --> B["🟡 Build a lesson widget<br/>an afternoon · React"]
    B --> C["🟡 Add a notes block<br/>an afternoon · React"]
    C --> D["🔴 Core work<br/>refactor · tests · audio · mobile"]
```

### 🟢 Write a teaching skill (5 minutes)

```bash
mkdir skills/my-skill && $EDITOR skills/my-skill/SKILL.md
```

```markdown
---
name: my-skill
description: One sentence: what it does and when the tutor should use it.
---

# My skill
1. Step one…
2. Step two…
```

It shows up in the `/` menu within seconds. Ideas: worked examples, interleaving, exam-cram, clinical case method, language drills, debate mode.

### 🟡 Build a lesson widget

Widgets live in [`src/components/explorable/`](src/components/explorable). Copy `FunctionPlot.jsx`, use the parts in `kit.jsx` (`Stage`, `Slider`, `Btn`, `useTween`), then register it in `WIDGETS` (`LessonPlayer.jsx`) and in `TYPES` plus the guide in [`src/plugins/explorable.ts`](src/plugins/explorable.ts).

**Wanted:** pendulum · circuits · molecules · gradient descent 3D · ECG reader · pharmacokinetics · supply & demand · cell cycle.

### 🟡 Add a notes block

Blocks are rendered in [`NotePage.jsx`](src/components/notes/NotePage.jsx) / [`Illustrated.jsx`](src/components/notes/Illustrated.jsx). Describe the new block in `NOTES_GUIDE` ([`src/plugins/notes.ts`](src/plugins/notes.ts)) so the model can use it.

### 🔴 Core work (good for experienced devs)

- Split `ConceptSurgeon.jsx` into feature modules
- Playwright tests + mock model in CI (no API keys needed)
- Mac/Linux one-command Manim install
- Audio overviews · mobile layout · accessibility pass

### How to send a change

1. Open or comment on an issue, so work isn't duplicated.
2. Fork → branch → change.
3. `npm run typecheck && npm run build` must pass.
4. Open a PR **with a screenshot or GIF**. This is a visual project.

Conventions are in [`AGENTS.md`](AGENTS.md): short, and it lists every feature with its files.
**UI style:** neo-brutalist (black 2px borders, hard shadows, mono uppercase labels). **Dependencies:** MIT/Apache/OFL/CC0, no paid services.

---

## 🗺️ Roadmap

- [x] Tutor chat with learning state, paths and choices
- [x] Course packs from PDFs and scans, with citations and figures
- [x] Manim videos, live widgets, interactive lessons
- [x] Handwritten notes with medical illustrations
- [x] Tutor roles and profession bridge
- [x] `/` commands, side chat, `/lase9`
- [ ] Study plan from documents: exam date → placement quiz → daily plan
- [ ] Learner model: mastery (BKT) + retention (FSRS) per concept
- [ ] More lesson widgets (physics, chemistry, medicine)
- [ ] AI illustration when no free image fits
- [ ] Audio overviews
- [ ] Mobile layout
- [ ] One-command install on Mac/Linux

---

## 🔒 Privacy

- No account needed. No telemetry.
- Threads, cards and progress live in your browser; generated media lives in `.data/` on your computer.
- The only outside calls are to the model provider you choose, the search provider if you enable it, and free illustration libraries for notes.

## Supabase (optional)

1. Create a Supabase project and enable **Anonymous sign-ins** (Authentication → Providers).
2. Run `supabase/migrations/0001_init.sql` in the SQL editor.
3. Fill `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.

## 🙏 Credits

Built on [Next.js](https://nextjs.org), the [AI SDK](https://ai-sdk.dev), [assistant-ui](https://www.assistant-ui.com), [Manim Community](https://www.manim.community), [manim-web](https://www.npmjs.com/package/manim-web), [pdf.js](https://mozilla.github.io/pdf.js/), [KaTeX](https://katex.org), [Rough.js](https://roughjs.com), [rough-notation](https://roughnotation.com), [perfect-freehand](https://github.com/steveruizok/perfect-freehand), and the Caveat and Patrick Hand fonts (SIL OFL).

Medical illustrations: [Servier Medical Art](https://smart.servier.com) (CC BY 4.0) and [Wikimedia Commons](https://commons.wikimedia.org). Credits are added to every note automatically.

## 📄 License

[MIT](LICENSE): free to use, change and share.

---

<div align="center">

**If Path of Learning helped something click, give it a ⭐. It helps other learners find it.**

</div>
