# Project Prompt: MedMnemonic (Firebase Edition)

## **1. Project Overview**
Build **MedMnemonic**, a high-energy, medical learning web application designed to help students master complex topics through Mnemonics, Spaced Repetition (SRS), and Gamification. The app targets three main streams: **Medicine, Dental, and Pharmacy**.

**Tech Stack Requirements:**
*   **Backend**: Firebase (Firestore, Auth, Functions).
*   **Frontend**: Next.js 14+ (App Router), Tailwind CSS.
*   **Design Style**: **Neo-Brutalism**. Use thick borders, hard black shadows, vibrant colors (Rose, Cyan, Green, Yellow), and playful hover animations.

---

## **2. Core Business Logic & Data Models**

### **A. Academic Hierarchy (The Knowledge Graph)**
The content is strictly organized. In Firestore, use a denormalized structure or referenced collections to represent:
1.  **Faculty**: The stream (e.g., Medicine, Dental, Pharmacy).
2.  **Year**: Academic level (e.g., 1st Year, Doctoral Cycle).
3.  **Semester**: (e.g., Semester 1, Semester 2).
4.  **Module**: Subject matter (e.g., Anatomy, Pharmacology).
    *   *Field*: `name`
5.  **Element**: Specific topic/chapter.
    *   *Field*: `slug` (SEO friendly).
    *   *Field*: `sourceId` (Original scraper reference).

### **B. Content Engine**
*   **Questions**: The atomic unit of learning.
    *   *Fields*: `text` (HTML/Markdown support), `options` (Array of objects: `{text, correct: boolean}`), `difficulty` (EASY, MEDIUM, HARD), `elementId` (reference).
    *   *Tags & Themes**: Categorization for cross-module shuffling (e.g., "Cardiology").
*   **Mnemonics (AidMemoire)**:
    *   Linked specifically to Questions.
    *   *Fields*: `mnemonic` (The memory hook), `explanation`, `visualPrompt` (text description of image), `imageUrl`.
    *   *Social*: `votes` (upvote count).

### **C. User Intelligence (Learning System)**
Implement a **Spaced Repetition System (SRS)** logic:
*   **LearningStats**: A collection per user tracking their relationship with each Question.
    *   *Fields*: `mastery` (0-3 level), `easeFactor` (multiplier), `reviewCount`, `lastReviewed`, `nextReview` (Timestamp).
*   **Sessions**: Interactive learning sets.
    *   Track `startTime`, `endTime`, `questionsAnswered`, `correctAnswers`.

---

## **3. Key Features & Functionality**

### **A. Landing Page ("Select Your Pain")**
*   **Concept**: A visual menu to choose the stream.
*   **Cards**:
    *   **Medicine**: "HARDCORE MODE" (Theme: Rose/Red).
    *   **Dental**: "PRECISION ART" (Theme: Cyan/Blue).
    *   **Pharmacy**: "ALCHEMY 101" (Theme: Green).
*   **Action**: Clicking a card routes to that stream's specific dashboard.

### **B. Dashboard (Student Intelligence)**
*   **Stats**: Display total questions mastered, streak days, and "Brain Power" score.
*   **Resume Button**: A giant global CTA to jump back into the last active session or suggested review.

### **C. Gamified Modes**
1.  **Quiz Mode**: Standard MCQ interface. Instant feedback (Green/Red highlighting).
2.  **Flashcards**: Flip-card interface for Mnemonics based on SRS `nextReview` dates.
3.  **Match**: A drag-and-drop game matching terms to definitions.
4.  **Blast**: A rapid-fire timed mode.

---

## **4. Firestore Schema Suggestion**

```json
// Collections
users/
  {userId}/
    profile: { name, faculty, year }
    stats/ (subcollection)
      {questionId}: { mastery: 2, nextReview: "2024-01-20..." }

content_hierarchy/
  // Store the tree structure here or in separate collections linked by parentId
  {id}: { type: "faculty|year|module", name: "Medicine", parentId: null }

questions/
  {questionId}: {
    text: "What is the nerve...",
    options: [{text: "A", correct: true}, ...],
    elementId: "ref_123",
    mnemonics: [{ text: "Remember A.B.C...", type: "text" }]
  }
```

## **5. Design Token Guide (Neo-Brutalism)**
*   **Borders**: `border-4 border-black` (3px to 4px).
*   **Shadows**: `shadow-[4px_4px_0px_0px_#000]` or `shadow-[8px_8px_0px_0px_#000]` for hover.
*   **Type**: Uppercase headers, variable bold weights.
*   **Colors**:
    *   `bg-rose-50` / `text-rose-700`
    *   `bg-cyan-50` / `text-cyan-700`
    *   `bg-green-50` / `text-green-700`
    *   `bg-yellow-100` (Accents)
