# Med Mnemonic - Project Context

## 🎯 Project Overview

**Med Mnemonic** is a comprehensive medical education platform designed for UIASS (L'Université Internationale Abulcasis des Sciences de la Santé) students. It provides an immersive, gamified learning environment with spaced repetition, flashcards, quizzes, and various study modes.

## 🏗️ Architecture

### Technology Stack
- **Framework**: Next.js 16+ (App Router, Turbopack)
- **Language**: TypeScript
- **Database**: SQLite with Prisma ORM
- **Styling**: Tailwind CSS with "Medical Futurism" design system
- **State Management**: React Hooks (useState, useEffect, useRef)
- **Persistence**: localStorage for session management

### Design Philosophy
- **Neobrutalism**: Bold borders, drop shadows, high contrast
- **Medical Futurism**: Dark blues, glassmorphism, clean typography
- **Immersive UX**: Full-screen study modes, gesture support, distraction-free
- **Accessibility**: Mobile-first, responsive design, keyboard navigation

## 📚 Core Features

### 1. Curriculum Management (Bibliothèque)
- **Hierarchy**: Faculty → Year → Semester → Module → Element → Questions
- **Dynamic Navigation**: CurriculumSelector with lazy-loading dropdowns
- **Theme/Category Support**: Cross-module categorization for topics like "Cardiology"

### 2. Study Modes

#### Learn Mode
- Spaced repetition algorithm (SM-2)
- Mastery tracking (0-3 levels)
- Adaptive question scheduling

#### Quiz Mode
- Customizable exam simulations
- Real-time progress tracking
- Performance analytics

#### Flashcards Mode
- Full-screen, immersive design
- Swipe gestures (Up: Learned, Down: Again)
- Side navigation buttons
- Visual feedback notifications

#### Take A Look Mode (Browse)
- Category-based browsing
- Sidebar with theme navigation
- Search with UltimateSearch component
- Tabs: All, À revoir, Appris, I am coming

#### Match Mode
- Term-definition matching game
- Timer-based challenges

#### Blast Mode
- High-speed quiz (10 seconds per question)
- Survival mode

### 3. Search & Filtering

#### UltimateSearch Component
- Real-time text search with 300ms debounce
- Difficulty filters (EASY, MEDIUM, HARD)
- Expandable filter panel
- Reusable across all pages

#### CurriculumSelector
- 6-level hierarchy filtering
- Category/Theme dropdown
- Session persistence via localStorage
- Responsive grid layout

### 4. Session Management
- **Deep Persistence**: Automatic save to localStorage
- **Smart Restoration**: Prevents race conditions with `useRef` guards
- **Context-Aware Navigation**: Faculty-specific dashboards
- **Resume Capabilities**: Return to exact study state

## 🗂️ Project Structure

```
med_mnemonic/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── hierarchy/           # Curriculum data
│   │   ├── questions/           # Question CRUD
│   │   └── stats/               # Analytics
│   ├── dashboard/               # Faculty dashboards
│   │   ├── [facultyId]/        # Dynamic faculty pages
│   │   └── page.tsx            # Global dashboard
│   ├── learn/                   # Learn mode
│   ├── quiz/                    # Quiz mode
│   ├── flashcards/              # Flashcards mode
│   ├── browse/                  # Take A Look mode
│   ├── match/                   # Match mode
│   ├── blast/                   # Blast mode
│   └── manager/                 # Admin/Library
├── components/
│   ├── dashboard/               # Dashboard widgets
│   ├── flashcards/              # Flashcard components
│   ├── learn/                   # Learn mode components
│   ├── quiz/                    # Quiz components
│   ├── search/                  # Search components
│   │   └── UltimateSearch.tsx
│   └── shared/                  # Shared components
│       └── CurriculumSelector.tsx
├── prisma/
│   ├── schema.prisma            # Database schema
│   └── seed.ts                  # Database seeding
├── lib/                         # Utility libraries
└── public/                      # Static assets
```

## 🎨 Design System

### Colors
- **Primary**: Indigo (#4F46E5)
- **Success**: Emerald (#10B981)
- **Warning**: Amber (#F59E0B)
- **Danger**: Rose (#F43F5E)
- **Neutral**: Slate (#64748B)

### Typography
- **Headings**: Font-black, uppercase, tracking-tighter
- **Body**: Font-bold, leading-relaxed
- **Labels**: Font-black, uppercase, tracking-widest, text-xs

### Components
- **Borders**: 4px solid black (neobrutalism)
- **Shadows**: `shadow-[8px_8px_0px_#000]`
- **Rounded**: `rounded-[32px]` for cards, `rounded-xl` for inputs
- **Transitions**: `transition-all duration-300`

## 📊 Database Schema

### Core Models
- `Faculty`, `Year`, `Semester`, `Module`, `Element`
- `Question` (with difficulty, tags, themes)
- `Theme` (cross-module categorization)
- `Tag` (flexible labeling)
- `LearningStat` (mastery tracking)
- `LearningSession` (session tracking)
- `AidMemoire` (mnemonics)
- `Comment` (question annotations)

### Key Relationships
- Hierarchical: Faculty → Year → Semester → Module → Element → Questions
- Cross-cutting: Questions ↔ Themes (many-to-many)
- Tracking: Questions ↔ LearningStats (one-to-many)

## 🚀 Recent Major Features

### Session Persistence Fix (Checkpoint 40)
- Fixed `CurriculumSelector` race condition
- Implemented `useRef` guard for restoration
- Added "GESTION STRUCTURE" → "ALLER À LA BIBLIOTHÈQUE"
- Optimized dashboard navigation

### Flashcards Redesign
- Full-screen, no-scroll layout
- Side-positioned navigation (Précédente/Suivante)
- Mastery buttons (Appris/À revoir)
- Vertical swipe gestures (Up: Learned, Down: Again)
- Real-time feedback notifications

### Category Filtering
- Added Theme/Category dropdown to CurriculumSelector
- Updated Hierarchy API (`?type=themes`)
- Updated Questions API (`?themeId=...`)
- Responsive 6-column layout

### Take A Look Mode
- Collapsible sidebar with theme navigation
- Tab filtering (All, À revoir, Appris, I am coming)
- UltimateSearch integration
- Responsive card grid

## 🔧 Development Workflow

### Running the App
```bash
npm run dev          # Development server
npm run build        # Production build
npm run start        # Production server
```

### Database Management
```bash
npx prisma migrate dev    # Create migration
npx prisma db push        # Push schema
npx prisma db seed        # Seed database
npx prisma studio         # Visual database editor
```

### Git Workflow
```bash
git checkout -b feature-name
# Make changes
git add .
git commit -m "feat: description"
git push origin feature-name
```

## 📝 Contributing Guidelines

See [CONTRIBUTING.md](./CONTRIBUTING.md) for detailed guidelines.

## 🏥 UIASS Integration

The platform is specifically designed for UIASS medical students with:
- Moroccan medical curriculum structure
- French language interface
- Faculty-specific content (Médecine, Dentaire, Pharmacie)
- Hierarchical organization matching UIASS pedagogy

## 📞 Support

For questions or issues, please open a GitHub issue or contact the development team.

---

**Last Updated**: January 2026
**Version**: 1.0.0
**Maintainers**: UIASS Development Team
