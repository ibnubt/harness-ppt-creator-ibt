---
name: deck-harness
description: Build an editable PowerPoint (.pptx) from a deck.json using ready layouts and designs. The look is light and crystal-like, with white cards, a two-line title, duotone icons and isometric illustrations (layouts include summary, swimlane, before/after, comparison table, screenshot with features, steps, schedule, chart). Use it for introduction, offer, solution or plan decks ("buat ppt", "deck perkenalan", "deck penawaran", "seperti deck biru kristal", "pakai deck harness"), and to add a new sample layout, block or design to the collection. Brand-neutral, the logos come from brands/. Not for photo-hero decks (hero-photo-deck) or workshop keynotes (keynote-gradient-deck).
---

# Deck harness

Content goes in `deck.json`; the engine owns positions, type sizes and colours. Run commands from this folder. User-facing files and messages are in Indonesian.

## Make a deck

1. Read the source once and write one message per slide. If the audience, purpose or facts are unclear, ask before building.
2. Look at `docs/galeri-layout.jpg` and pick a layout per slide. `node bin/deck.js list` gives every layout, design, block and field.
3. `node bin/deck.js new <folder> --title "..." --design biru-kristal --brand <name> --from sampul,ringkasan,...`. A folder without "/" goes to `decks/`; pass a full path to keep the deck in the user's project folder.
4. Replace all sample content in `deck.json`, including the footer and notes. Nothing from the samples may remain.
5. `node bin/deck.js build <folder> --fast` until there are 0 warnings. Shorten the text; do not lower type sizes.
6. `node bin/deck.js build <folder>` once, then open `out/overview.jpg`. Zoom into a slide only if something looks off.

`brands/` and `decks/` are local and ignored by git. Only `brands/contoh` is in the repo.

## New pictures

First look in `assets/illustrations/`. For anything missing, write `images.json` in the deck folder and run `node bin/deck.js image <folder>` (format: `docs/membuat-gambar.md`).

- It needs `OPENAI_API_KEY` in `.env` and uses the user's API credit. List every picture the deck needs first, so one or two calls cover them. If the key is missing, ask the user to fill in `.env` themselves, or use `--prompt` and let them draw the sheet in ChatGPT.
- Never print, read aloud or copy the contents of `.env`, and never put a key in any other file.
- Open the `-cek.jpg` file afterwards: right order, nothing cut off, no white rim.

## Rules the engine cannot check

Read `docs/aturan-design.md`. The ones most often broken: no pictures, facts, tabs or page numbers in the top band; no same layout three times in a row; crop screenshots until readable; use only facts from the source, and put uncertain points in the notes.

## Grow the collection

- New layout: `docs/menambah-layout.md`. Prefer combining existing blocks in a `slide.json`; write a new block only when the shape cannot be built from them.
- New design: `docs/menambah-design.md`.
- Use neutral sample content only: no client names, real figures, internal screenshots or company logos.
- Finish with `npm test` (0 warnings), then `node bin/deck.js gallery layouts --only <name>` (or `gallery designs --only <name>`), and look at the new preview.
