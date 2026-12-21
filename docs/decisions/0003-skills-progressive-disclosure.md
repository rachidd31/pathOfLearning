# 0003 · Skills and talents: load only what this turn needs

**Decision:** teaching skills are `skills/<name>/SKILL.md` (Agent Skills format). Only names + descriptions go into every request; the tutor calls `load_skill` for the body. Talents from the Talent Tree: 2 in full per turn (rotating), the rest by name only.
**Why:** one huge prompt dilutes attention and costs tokens on every turn. Skills are versionable files that the evals can exercise.
