# 🏥 MedMnemonic: Premium Medical Learning Platform

MedMnemonic is a production-grade academic platform designed specifically for medical students. It transforms complex curriculum data into an interactive, high-performance learning experience using Spaced Repetition (SRS), AI-generated Mnemonics, and Gamified study modes.

![Medical Futurism Design](https://img.shields.io/badge/Design-Medical_Futurism-indigo)
![Architecture](https://img.shields.io/badge/Architecture-Atomic_Modular-emerald)
![Type Safety](https://img.shields.io/badge/Type_Safety-100%25-blue)

---

## 🧬 Project Philosophy

The platform is built on three pillars:
1.  **Atomic Architecture**: Every UI element is an independent, reusable component.
2.  **Strict Resilience**: 100% Zod validation on API boundaries and global error/loading guardrails.
3.  **Medical Premium Aesthetics**: A "Futuristic Medical" UI that is clean, high-contrast, and professional.

---

## 🏗️ Technical Architecture

```mermaid
graph TD
    UI[Next.js App Router] --> Context[Selection & Toast Contexts]
    Context --> API[Zod-Validated API Routes]
    API --> Prisma[Prisma ORM / SQLite]
    API --> Gemini[Google Gemini 2.0 AI]
    Scraper[Sakai Scraper] --> API
```

### Key Components
- **Hierarchy Engine**: Lazy-loaded curriculum navigator (Faculty -> Element).
- **SRS Core**: SM-2 algorithm implementation for intelligent question prioritization.
- **AI Mnemonic Studio**: Context-aware mnemonic generation with Gemini 2.0.
- **Game Engine**: Type-safe "Blast" and "Match" interactive learning modes.

---

## 🛡️ Production Guardrails

- **Rate Limiting**: Built-in protection for expensive AI endpoints.
- **Lazy Loading**: Incremental data fetching for massive medical curricula.
- **Global Resilience**: Next.js 16.1 error boundaries and loading templates.
- **Validation**: Schema-first development with Zod.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A Google Gemini API Key

### Installation
1.  **Clone the repository**
2.  **Configure environment**
    ```env
    DATABASE_URL="file:./dev.db"
    GEMINI_API_KEY="your_key_here"
    ```
3.  **Initialize Database**
    ```bash
    npx prisma generate
    npx prisma db push
    npm run dev
    ```

---

## 👨‍🔬 Roadmap
- [x] Spaced Repetition Engine
- [x] Faculty-Aware Hierarchy
- [x] AI Mnemonic Generation
- [x] Global Toast System
- [x] Enterprise Scalability Refactor
- [ ] Mobile PWA Optimization
- [ ] Collaborative Study Groups

---
*Built with ❤️ for the medical community.*
