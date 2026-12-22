---
name: deck-harness
description: Build an editable PowerPoint (.pptx) from a deck.json. Every slide is arranged from its own content (key numbers, feature lists, before/after, platform and modules, hierarchy, architecture, timeline, steps, swimlanes, schedules, tables, charts, screens), every illustration is generated for that slide, and each full build ends with an audience check in which a first-time reader says what each slide told them. The look is light and crystal-like, with white cards, a two-line title, duotone icons and isometric illustrations. Use it for introduction, offer, solution, proposal or plan decks ("buat ppt", "deck perkenalan", "deck penawaran", "proposal teknis", "seperti deck biru kristal", "pakai deck harness"), and to add a new sample layout, block or design to the collection. Brand-neutral, the logos come from brands/. Not for photo-hero decks (hero-photo-deck) or workshop keynotes (keynote-gradient-deck).
---

# Deck harness

Read `AGENTS.md` in this folder before starting, and follow it. It holds the workflow, the table from content shape to block, the picture rules and the audience check.

Short version:

1. `audience`, `purpose` and `known` at the top of `deck.json`; a `message` for every content slide before any block.
2. `node bin/deck.js new <folder> --title "..." --brand <name>`, then slide `blocks` chosen by the shape of the content; the harness arranges and sizes them.
3. Every picture is `{ "gen": "..." }` for that slide's content. The sample pictures never go into a client deck.
4. `node bin/deck.js build <folder> --fast` until 0 warnings, then `node bin/deck.js build <folder>`, read `out/periksa-audiens.md`, fix, and repeat until `STATUS: SIAP`.
5. Never print or copy `.env`.
