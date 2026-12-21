# Feature Documentation

## 📚 Study Modes

### Learn Mode
**Location**: `/mnemonic/learn`

**Features**:
- Spaced repetition algorithm (SM-2)
- 4 mastery levels (0-3)
- Adaptive question scheduling
- Real-time progress tracking
- Performance analytics

**User Flow**:
1. Select curriculum via CurriculumSelector
2. Click "Start Learning"
3. Answer questions
4. Review results with mastery updates

**Technical Details**:
- Uses `LearningStat` model for tracking
- Calculates next review dates
- Updates ease factor based on performance

### Quiz Mode
**Location**: `/mnemonic/quiz`

**Features**:
- Customizable exam simulations
- Timer support
- Real-time scoring
- Detailed results page

**User Flow**:
1. Configure quiz (curriculum, difficulty, count)
2. Answer all questions
3. Submit for grading
4. Review results with explanations

### Flashcards Mode
**Location**: `/mnemonic/flashcards`

**Features**:
- Full-screen, immersive interface
- 3D flip animations
- Side navigation (Précédente/Suivante)
- Mastery buttons (Appris/À revoir)
- Swipe gestures (Up: Learned, Down: Again)
- Real-time feedback notifications
- Shuffle option

**User Flow**:
1. Select questions via CurriculumSelector
2. Review flashcards
3. Mark as Learned or Again
4. Navigate with buttons or swipes

**Technical Details**:
- Uses CSS 3D transforms for flip
- Touch events for gesture support
- Notification system with auto-dismiss

### Take A Look Mode
**Location**: `/mnemonic/browse`

**Features**:
- Category-based browsing
- Collapsible sidebar
- Theme navigation
- Tab filtering (All, À revoir, Appris, I am coming)
- UltimateSearch integration
- Responsive card grid

**User Flow**:
1. Select category from sidebar (or All Categories)
2. Use search to filter by text
3. Switch tabs for mastery status
4. Browse questions in grid layout

**Technical Details**:
- Dynamic theme fetching from API
- Client-side search filtering
- Toggle sidebar for more space

### Match Mode
**Location**: `/mnemonic/match`

**Features**:
- Term-definition matching
- Timer-based scoring
- Drag-and-drop interface
- Visual feedback

### Blast Mode
**Location**: `/mnemonic/blast`

**Features**:
- High-speed quizzing (10s per question)
- Survival scoring
- Hardcore difficulty

## 🔍 Search & Filtering

### UltimateSearch Component
**Location**: `components/search/UltimateSearch.tsx`

**Features**:
- Real-time text search with 300ms debounce
- Difficulty filtering (EASY, MEDIUM, HARD, ALL)
- Expandable filter panel
- Active search indicator
- Clear button

**Usage**:
```tsx
<UltimateSearch
    onSearchChange={(term, filters) => {
        // Handle search
    }}
    placeholder="Search questions..."
/>
```

**Props**:
- `onSearchChange`: Callback with search term and filters
- `placeholder`: Optional search input placeholder

### CurriculumSelector Component
**Location**: `components/shared/CurriculumSelector.tsx`

**Features**:
- 6-level hierarchy filtering
- Category/Theme dropdown
- Session persistence
- Lazy loading
- Responsive grid layout
- Restoration guard (prevents race conditions)

**Hierarchy Levels**:
1. Faculty (optional, if not scoped)
2. Year
3. Semester
4. Module
5. Element
6. Category/Theme

**Usage**:
```tsx
<CurriculumSelector
    facultyId={facultyId} // Optional
    onSelectionChange={(selection) => {
        // Handle selection
    }}
    title="🔍 FILTRER LE CONTENU" // Optional
/>
```

## 📊 Dashboard System

### Global Dashboard
**Location**: `/mnemonic/dashboard`

**Features**:
- Cross-faculty statistics
- Game Center with all study modes
- Quick navigation
- "ALLER À LA BIBLIOTHÈQUE" button

### Faculty Dashboard
**Location**: `/mnemonic/dashboard/[facultyId]`

**Features**:
- Faculty-specific stats
- CurriculumSelector (scoped to faculty)
- MasteryDashboard widget
- Game Center
- Contextual navigation

**Components**:
- `FacultyDashboardClient` - Main client component
- `GameModesGrid` - Study mode launcher
- `MasteryDashboard` - Progress visualization

## 🎮 Game Center

**Features**:
- Visual cards for each study mode
- Context-aware linking (passes facultyId, selections)
- Responsive grid layout
- Hover animations

**Modes Available**:
1. Mode Apprentissage (Learn)
2. Mode Quiz
3. Flashcards
4. Mode Match
5. Take a Look
6. Mode Blast

## 📚 Library (Bibliothèque)

**Location**: `/mnemonic/manager`

**Features**:
- Curriculum hierarchy management
- Question browsing
- Content organization
- Admin tools

**Sub-pages**:
- `/mnemonic/manager/hierarchy` - Hierarchy editor
- `/mnemonic/manager/questions` - Question management
- `/mnemonic/manager/import` - Bulk import

## 💾 Session Persistence

**Features**:
- Automatic save to localStorage
- Smart restoration with race condition guard
- Deep context preservation
- Resume capabilities

**Persisted Data**:
```typescript
{
    facultyId?: string;
    yearId?: string;
    semesterId?: string;
    moduleId?: string;
    elementId?: string;
    themeId?: string;
    timestamp: string;
}
```

**Key**: `med_mnemonic_session_v1`

**Implementation**:
```typescript
const isRestored = useRef(false);

useEffect(() => {
    const saved = localStorage.getItem('med_mnemonic_session_v1');
    if (saved) {
        const parsed = JSON.parse(saved);
        // Restore state
    }
    isRestored.current = true;
}, []);

useEffect(() => {
    if (!isRestored.current) return;
    // Save state
}, [dependencies]);
```

## 🎨 Design System

### Theme
- **Primary**: Indigo
- **Success**: Emerald
- **Warning**: Amber
- **Danger**: Rose

### Components
- Cards: `border-4 border-black rounded-[32px] shadow-[8px_8px_0px_#000]`
- Buttons: `bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black`
- Inputs: `bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3`

### Animations
- Transitions: `transition-all duration-300`
- Hover: `hover:scale-105 hover:shadow-lg`
- Active: `active:scale-95`

## 🔔 Notifications

**Features**:
- Auto-dismiss (2000ms)
- Color-coded (Success/Info)
- Smooth animations
- Non-blocking

**Usage** (in Flashcards):
```typescript
const [notification, setNotification] = useState<{message: string, type: 'success' | 'info'} | null>(null);

const showNotification = (message: string, type: 'success' | 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 2000);
};
```

## 📱 Mobile Support

### Touch Gestures
- **Flashcards**:
  - Swipe Up: Mark as Learned
  - Swipe Down: Mark as Again
  
### Responsive Design
- Mobile-first approach
- Breakpoints: `sm`, `md`, `lg`, `xl`
- Collapsible sidebars
- Touch-optimized buttons

## 🔗 Navigation

### Context Preservation
All study modes receive and preserve:
- `facultyId`
- Curriculum selections
- Difficulty settings

### Back Navigation
All modes have "← Dashboard" links that:
- Return to faculty-specific dashboard if context exists
- Fall back to global dashboard
- Maintain session state

---

**For implementation details, see [DEVELOPMENT.md](./DEVELOPMENT.md)**
