# Deck harness: instructions for agents

This repo turns a `deck.json` into an editable PowerPoint. You write the content and its shape; the engine owns positions, sizes, type and colours. Run every command from this folder. Everything the user reads (slides, notes, messages to them) is in Indonesian unless the deck is in English.

The layouts in `layouts/` show what the blocks can do. They are not templates. A deck that looks like the gallery with new words was not designed for its content, and the build reports it (`contoh`, `ragam`).

## Workflow

1. **Understand the brief.** Read the sources once. Write at the top of `deck.json`:
   - `audience`: who will watch, e.g. "manajer operasional klien yang belum pernah melihat sistem ini"
   - `purpose`: what they should decide or do afterwards
   - `known`: acronyms this audience already knows
   If the audience, purpose or facts are unclear, ask the user before building.
2. **One message per slide.** For every content slide write `message`: the one sentence the audience must take away. The title states that message. Then pick the shape of the content (table below). Do this for the whole deck before writing any blocks.
3. **Start the deck.** `node bin/deck.js new <folder> --title "..." --brand <name> --design biru-kristal` writes an empty frame. Fill every `isi: ...`. A folder name without "/" goes to `decks/`; pass a full path to keep the deck in the user's project folder.
4. **Write the blocks.** Give each slide `blocks: [...]` and let the harness arrange them: key numbers on the left, the main block in the middle, picture and lead on the right, wide diagrams across. Widths, heights and tile columns are computed from how much each block holds. Use `columns` with `w` and `h` only when the result needs correcting.
5. **A picture made for each slide.** Every picture field (`art`, `image`, takeaway `art`) is `{ "gen": "2-4 concrete objects in English", "name": "short-name" }` describing that slide's content. The pictures in `layouts/_gambar` belong to the samples and never appear in a client deck. The build draws every missing `{ gen }` when `OPENAI_API_KEY` is set; without it, dashed boxes say what goes where and STATUS says what is missing. Never invent another way around a missing key: tell the user.
6. **Fast builds.** `node bin/deck.js build <folder> --fast` until there are 0 warnings. Shorten text; never lower type sizes. Warning kinds are listed in README.md.
7. **Full build with the audience check.** `node bin/deck.js build <folder>` draws the pictures, exports PDF, `out/overview.jpg`, and slide pictures, then asks a first-time reader what each slide says (next section). Open `out/overview.jpg` once, then read `out/periksa-audiens.md`. Fix every slide under "Membingungkan"; under "Tertangkap sebagian" fix contradictions, missing units, unexplained terms and anything that changes the message. Build again until the last lines say `STATUS: SIAP`, or until what remains needs the user.
8. **Report.** Give the user the paths of the pptx, pdf and overview, the STATUS lines, and the decisions only they can make. Keep it short.

## The audience check

The question: would someone who has never seen this deck get each slide at once, or be confused?

- **Rules on deck.json**, every build: `singkatan` (acronym not spelled out where it first appears), `pesan` (content slide without `message`), `padat` (over 100 words; reference tables get `"lampiran": true`), `judul` (two slides with the same title), `bagian` (10+ content slides with no divider).
- **A first-time reader**, every full build. The reader sees only the slide pictures, in order, as the `audience` you wrote. It never sees `deck.json`, the sources or your messages, so its answer is not anchored on what you meant. For each slide it says what it understood, what confused it, which terms it did not know, and a clarity score of 1 to 5. Then what it understood was meant is compared with each `message`, and one fix is proposed per slide.
  - With `OPENAI_API_KEY`: a vision model is the reader (`OPENAI_REVIEW_MODEL`, default `gpt-6.2-sol`).
  - Without a key: the build writes `out/periksa/tugas.md`. Hand that file and the slide pictures it lists to a reader that has not seen the deck: in Claude Code a new subagent told to open only those files; elsewhere a new chat. Save its answer as `out/periksa/jawaban.json`, run `node bin/deck.js periksa <folder>`, then compare each captured message with `message` yourself.
- A slide counts as confusing when the reader scores it 3 or lower (2 for cover, divider and closing) or understood something else. Fix the slide, not the message: a clearer title, the acronym spelled out, a unit on the number, fewer points, or a picture that shows the subject.

## Content shape to block

| The content is | Block |
|---|---|
| 1-4 numbers the audience must remember | `stat` (the focal point) or `kpis` (stacked, beside other content) |
| A series of numbers | `chart` |
| Features, needs, benefits (3-8 points) | `tiles` |
| The one message the slide must land | `lead` (at most one per slide) |
| Before and after, old way and new way | `compare` |
| One platform and its modules or users | `hub` |
| Organisation, access levels, group > entity > branch | `tree` |
| System, components, integration, data flow | `arch` |
| Steps in order | `phases` |
| Moments in time: retention, milestones, roadmap | `timeline` |
| Weeks or months of work | `schedule` |
| Who does what at each stage | `lanes` |
| Options compared on criteria, specifications, prices | `table` |
| A screen or a product | `picture` with a cropped screenshot |
| A short note or assumption | `text` |

`node bin/deck.js list` gives every block and field. `examples/pemantauan-armada/deck.json` is a complete deck written this way.

## Rules the engine cannot check

From `docs/aturan-design.md`, the ones most often broken: no pictures, facts, tabs or page numbers in the top band; crop screenshots until they are readable; use only facts from the sources and put uncertain points in the speaker notes; plain Indonesian, technical terms kept, acronyms spelled out once.

## Secrets and the public repo

- Never print, read aloud or copy the contents of `.env`, and never put a key in any other file.
- `brands/` (except `brands/contoh`), `decks/` and every `out/` folder stay local. The repo is public: no client names, client content, real figures, internal screenshots or company logos in anything committed.

## Grow the collection

- New layout or block: `docs/menambah-layout.md`. Combine existing blocks first; write a new block only for a shape they cannot make. A new block may export `prefer` and `need` so the harness can size it.
- New design: `docs/menambah-design.md`.
- Finish with `npm test` (0 warnings), then `node bin/deck.js gallery layouts --only <name>` and look at the new preview.
