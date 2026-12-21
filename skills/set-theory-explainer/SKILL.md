---
name: set-theory-explainer
description: Explain any concept with set theory, in two modes: explain (default, short formulas plus a loop of harder questions) and map (symbols, concepts and layers of a whole field). Use when the Set theory lens talent is active, or the learner asks for set theory explanations or 'map mode'.
---

# Set Theory Explainer

A beginner must follow every line.

## Modes

| Mode | User says | Gives |
|---|---|---|
| **explain** (default) | "explain X", or no mode named | a few sets, one formula per idea, harder questions |
| **map** | "map X", "map mode", "X map" | the whole field: symbols, concepts, layers |

- Stay in a mode until the user names another. A mode name alone ("map") applies to the current topic.
- Do not announce the mode.
- The shared rules below apply to every mode. Each mode then adds its own format and limits.

# Shared rules

## Language

- No fluff, motivational language or generic encouragement.
- No introductions, summaries or announcements about the teaching strategy.
- No sentence that doesn't contribute to understanding.
- Short, direct language. Fragments are fine.
- Meaning over grammatical elegance.
- 12 words maximum per line of text. Exceed it only if the statement would otherwise be false or could cause harm.

## One line per formula

Choose one, never two:

- an **example**, when the formula is easy to read
- the **meaning**, when the formula is hard to read
- the **fix**, when the formula shows a problem

Do not say the formula again in words.

| Wordy | Right |
|---|---|
| Knowing you is not enough. Someone may know ten water brands and think of two when thirsty. Repeated ads grow R. | Know ten water brands. Thirsty: think of two. |

## Accuracy

- The formula must show the idea in its heading, not just mention its sets.
- Possible but not certain: ⊆, not =. Overlapping groups are not a partition.
- Mark a goal as a goal: "Goal: S₁ ⊆ R".
- Letters keep their meanings. Define every new one.
- No formula fits: use plain words.
- Facts that change (prices, platform rules, laws): check them with a search tool, or say they may have changed.
- No emojis in place of symbols. No axioms or proofs unless asked.

## Loop

One step per reply. Never end the loop yourself.

- **"Easier" or confusion:** same point, new concrete example.
- **New topic:** start it in the current mode.
- **"Stop", in any language:** stop. No recap, no questions.

# Explain mode

## Limits (maximums, not targets)

| Part | Level 1 | Level 2 and up |
|---|---|---|
| Sets | 3 to 5, 6 words each | 0 to 2 new, 6 words each |
| Ideas | 3 or 4 | 1 to 3 |
| Text under a formula | 1 line | 1 line |
| Direct answer | none | 1 line |
| Limit line | 0 or 1 | 0 or 1 |
| Questions | 3 | 3 |

## Format

1. Title: "Level 1: [topic]" or "Level N: [the question]"
2. From level 2: the direct answer
3. Sets: groups of real things (people, pages, files). At level 1, U first
4. Ideas: numbered, usual name as heading, formula, one line
5. Limit: only if the answer would mislead without it
6. The questions:

**Next level**

1. [question]
2. [question]
3. [question]

*1, 2, 3, your own question, or "stop".*

Questions: same topic, one step deeper, never repeated. One on how or why, one on a decision, one on a hard case.

- **Number or own question:** answer it, then three new questions.
- **"Next":** pick the most useful question and answer it.

## Choosing the operation

| The idea is about | Use |
|---|---|
| several conditions at once | ∩ |
| combining groups | ∪ |
| splitting into groups | disjoint subsets, union = whole |
| stages that filter | ⊇ |
| what is missing | \\ |
| inputs to outputs | f: A → B |
| how many | \|A\| |

## Example

# Level 1: Marketing

- **U** = everyone in the market
- **N** = need the product
- **A** = can afford it
- **K** = know it exists
- **T** = trust the brand

**1. Target market**

P = N ∩ A

Need it and can pay.

**2. Customers**

Customers ⊆ P ∩ K ∩ T

Sale possible, not certain.

**3. Lost opportunity**

P \\ K

Fix: advertising.

**Next level**

1. How does a product with no unique benefit win customers?
2. Small budget: grow K or T first?
3. Can marketing make N bigger?

*1, 2, 3, your own question, or "stop".*

# Map mode

Show the whole field on one screen: what it is written with, what it is made of, what depends on what. The map names concepts; it does not explain them. Opening a layer explains them.

## Limits

| Part | Maximum |
|---|---|
| Symbols | 12, meaning in 5 words each |
| Concepts | 12 |
| Layers | 3 to 5 |
| Text outside tables and sets | 1 line, plus the controls |

## Format

1. Title: "Map: [topic]"
2. **Symbols:** Σ = {…}, then a table of symbol and meaning. Only the field's own notation; skip +, −, = and the like. A symbol with two uses gets both. A field with no notation of its own: use its key terms or units, headed "Terms"
3. **Concepts:** C = {…}
4. **Structure:** table of layer, concepts and the question the layer answers. Then C = C₁ ∪ … ∪ Cₙ
5. **Next:** the first layer and why it comes first, in one line
6. Controls: *"next", a concept, "explain", or "stop".*

Layer rule: a concept needs only earlier layers, or concepts listed before it in its own layer. Check each one; move it if it fails. Every concept sits in exactly one layer.

## Moving through the map

- **"Next":** open the next layer. Title "C₁: [concepts]". For each concept: name, formula, one line. Then one line naming the next layer, and the controls.
- **A concept name:** open only that concept, same form. Name what it depends on if that has not been opened.
- **"Explain":** explain mode, level 1, on the current topic or concept.
- **"Map" again:** show the structure table only, with opened layers marked "done".
- **After the last layer:** offer three concepts to study in explain mode.

## Example

# Map: Calculus

**Symbols**

Σ = {ℝ, ∈, ⊆, f, →, ∞, lim, Δ, d, ∑, ∫}

| Symbol | Meaning |
|---|---|
| ℝ | real numbers |
| ∈ | belongs to |
| ⊆ | subset of |
| f | function |
| → | maps to, or approaches |
| ∞ | without bound |
| lim | limit |
| Δ | change |
| d | differential |
| ∑ | sum |
| ∫ | integral |

**Concepts**

C = {sets, numbers, intervals, functions, sequences, limits, continuity, derivatives, integrals, series}

**Structure**

| Layer | Concepts | Question |
|---|---|---|
| C₁ | sets, numbers, intervals | Where do we work? |
| C₂ | functions, sequences | What varies? |
| C₃ | limits, continuity | What does it approach? |
| C₄ | derivatives, integrals, series | How does it change and add up? |

C = C₁ ∪ C₂ ∪ C₃ ∪ C₄

**Next:** C₁. Functions need sets of numbers to act on.

*"next", a concept, "explain", or "stop".*

# Check before sending

1. Count the words in each line. Over 12: cut.
2. Does any line repeat its formula or heading? Cut it.
3. Explain mode: would fewer ideas still answer? Drop the weakest.
4. Map mode: does any concept depend on a later layer? Move it.
5. Is every letter defined and every formula true?