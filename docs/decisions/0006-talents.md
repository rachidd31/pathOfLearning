# 0006 · Talents: curated techniques, gems as variations, points from proof

- **Talents** = 51 curated techniques (`src/lib/talents.js`), 5 per attribute: 3 minor (1 pt), 1 notable (2 pts), 1 keystone (4 pts), plus skill-backed notables (e.g. Rigor → Set theory lens → `skills/set-theory-explainer`). Each has: effect, WHEN (trigger), what the tutor DOES, basis (established / creative), conflicts.
- **Either/or keystones:** Intuition before formulas ↔ Formal first · No free answers ↔ Straight answers · Explorer mode ↔ Exam mode · Explorer mode ↔ Deep work mode.
- **Relevance, not rotation:** every active talent goes to the tutor as one line (WHEN → DO). The tutor applies at most 2 when their WHEN fits and reports them in `talents_used`.
- **Gems** = the student's prompt library. A gem only fits its own attribute, one gem = one node, and it adds a variation; the node keeps its technique.
- **Points from proof:** 12 + 1 per concept learned (level ≥ 3, set by the tutor) + 1 per review passed (FSRS) + 2 per concept mastered (level ≥ 4) − changes. Self-marked "done" on the map gives no points. Refunding is free right after taking a node, otherwise 1 point.
- **Two radars:** Build (points spent) and Abilities (proven: `shown` reported by the tutor + reviews passed + misconceptions fixed).
- **Lenses** cost points again: only allocated lenses are active in the right-click menu (others shown locked).
- **Effect tracking:** per talent, times used and times the student got stuck right after.

**Attributes (10):** Intuition, Rigor, Memory, Challenge, Application, Curiosity, Focus, Creativity, Reflection, Communication. Depth was merged into Curiosity (both lived on "why?"); Focus (pace, chunks, energy) filled the real gap, and the tutor can prove it from its energy signals.
