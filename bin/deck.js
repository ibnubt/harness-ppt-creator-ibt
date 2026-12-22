#!/usr/bin/env node
// Commands: list | new | build | gallery | test. Run without arguments for help.
const fs = require('fs'), path = require('path');
const { buildDeck, loadDesign, listDesigns, listDirs, readJson, PAGES, BLOCKS, ROOT } = require('../engine');

const HELP = `node bin/deck.js <perintah>

  list                          daftar layout, design, dan blok beserta isiannya
  new <folder> [pilihan]        mulai deck baru dari contoh layout
      --from sampul,ringkasan   layout yang dipakai, sesuai urutan slide
      --design biru-kristal     --brand contoh     --title "Judul deck"
  build <folder> [pilihan]      buat PowerPoint, PDF, dan gambar semua slide
      --fast                    PowerPoint saja, untuk cek cepat
      --design biru-langit      coba design lain tanpa mengubah deck.json
  image <folder> [pilihan]      gambar ilustrasi di <folder>/images.json (perlu OPENAI_API_KEY)
      --prompt                  tulis prompt-nya saja, untuk ditempel ke ChatGPT
      --redo nama1,nama2        gambar ulang yang disebut
  gallery [layouts|designs]     perbarui gambar contoh dan docs/galeri.md
      --only nama1,nama2        hanya yang disebut, mis. yang baru ditambah
  test                          bangun semua contoh di semua design, harus tanpa peringatan

<folder> tanpa "/" berarti decks/<folder>.`;

const DEFAULT_DESIGN = 'biru-kristal';
const [cmd, ...rest] = process.argv.slice(2);
const opt = {}, args = [];
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith('--')) args.push(rest[i]);
  else if (['--fast', '--prompt'].includes(rest[i])) opt[rest[i].slice(2)] = true;
  else opt[rest[i].slice(2)] = rest[++i];
}
const rel = f => path.relative(process.cwd(), f) || '.';
const deckDir = a => { if (!a) throw new Error('sebutkan folder deck-nya'); return path.resolve(a.includes('/') || a === '.' ? a : path.join(ROOT, 'decks', a)); };
const layouts = () => listDirs('layouts', 'slide.json').map(name => ({ name, ...readJson(path.join(ROOT, 'layouts', name, 'slide.json')) }))
  .sort((a, b) => a.group.localeCompare(b.group) || (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name));
const SAMPLE = { title: 'Contoh layout', lang: 'id', brand: 'contoh', tagline: 'Nama Aplikasi', footer: { left: 'Nama Deck | Bulan Tahun', right: 'TOPIK SATU • TOPIK DUA' } };
const TMP = path.join(ROOT, 'out');
const sampleDeck = (slides, design, out) => buildDeck({ ...SAMPLE, design, slides }, { dir: TMP, out: path.join(TMP, out), sampler: true });

function list() {
  console.log('LAYOUT (layouts/)');
  let g = '';
  for (const l of layouts()) { if (l.group !== g) console.log(`\n  ${g = l.group}`); console.log(`    ${l.name.padEnd(20)} ${l.use}`); }
  console.log('\nDESIGN (designs/)\n');
  for (const n of listDesigns()) { const d = loadDesign(n); console.log(`    ${n.padEnd(20)} ${d.about} [${d.status}]`); }
  const show = (title, all) => { console.log(`\n${title}\n`); for (const [n, d] of Object.entries(all)) { console.log(`    ${n}: ${d.about}`); for (const [k, v] of Object.entries(d.fields)) console.log(`        ${k.padEnd(12)} ${v}`); } };
  show('HALAMAN (engine/pages/), isian "page"', PAGES);
  show('BLOK (engine/blocks/), isian "type". Semua blok juga menerima title, icon, dan h', BLOCKS);
}

function create() {
  const dir = deckDir(args[0]), file = path.join(dir, 'deck.json');
  if (fs.existsSync(file)) throw new Error(`${rel(file)} sudah ada`);
  const all = Object.fromEntries(layouts().map(l => [l.name, l])), names = (opt.from || 'sampul,ringkasan,penutup').split(',').map(s => s.trim());
  const bad = names.filter(n => !all[n]);
  if (bad.length) throw new Error(`layout tidak ada: ${bad.join(', ')}. Lihat: node bin/deck.js list`);
  const design = opt.design || DEFAULT_DESIGN; loadDesign(design);
  const title = opt.title || path.basename(dir);
  const deck = { title, lang: 'id', design, brand: opt.brand || 'contoh', tagline: title, footer: { left: title, right: '' }, slides: names.map(n => ({ ...all[n].slide, notes: '' })) };
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(deck, null, 1) + '\n');
  console.log(`${rel(file)} dibuat, ${names.length} slide. Ganti isinya, lalu: node bin/deck.js build ${args[0]}`);
}

function report(r) {
  r.warnings.forEach(w => console.log('  ' + w));
  if (r.missing.length) console.log('  gambar tidak ditemukan: ' + r.missing.join(', ') + '. Untuk membuatnya: docs/membuat-gambar.md');
}
async function build() {
  let dir = deckDir(args[0]), file = path.join(dir, 'deck.json');
  if (dir.endsWith('.json')) { file = dir; dir = path.dirname(dir); }
  if (!fs.existsSync(file)) throw new Error(`${rel(file)} tidak ada`);
  const deck = readJson(file), name = String(deck.title || path.basename(dir)).replace(/[/\\:*?"<>|]/g, '-') + (opt.design ? ` (${opt.design})` : '');
  const out = path.join(dir, 'out', name + '.pptx'), r = await buildDeck(deck, { dir, out, design: opt.design });
  report(r);
  console.log(`${rel(out)}: ${r.slides} slide, ${r.warnings.length} peringatan, design ${r.design}`);
  if (opt.fast) return;
  const { toPictures, overview } = require('../engine/render'), p = toPictures(out, path.join(dir, 'out', 'preview'));
  fs.renameSync(p.pdf, out.replace(/\.pptx$/, '.pdf'));
  await overview(p.slides, path.join(dir, 'out', 'overview.jpg'));
  console.log(`${rel(path.join(dir, 'out', 'overview.jpg'))}: semua slide dalam satu gambar`);
}

async function image() {
  const dir = deckDir(args[0]), file = path.join(dir, 'images.json');
  if (!fs.existsSync(file)) throw new Error(`${rel(file)} tidak ada. Contohnya di docs/membuat-gambar.md`);
  await require('../engine/images').makeImages(readJson(file), dir, { redo: opt.redo ? opt.redo.split(',') : [], promptOnly: opt.prompt });
}

/** a drawn sheet of five shapes must come back as five pictures, on a transparent and on a white background */
async function testCutter() {
  const { cutSheet, rowsOf } = require('../engine/images'), sharp = require('sharp'), names = ['a', 'b', 'c', 'd', 'e'], file = path.join(TMP, 'test', 'lembar.png');
  const size = [200, 240, 280, 220, 260], shapes = size.map((s, i) => `<rect x="${256 + (i % 3) * 512 - s / 2}" y="${256 + Math.floor(i / 3) * 512 - 90}" width="${s}" height="180" rx="30" fill="#1565C0"/>`).join('');
  for (const bg of ['', '<rect width="1536" height="1024" fill="#fff"/>']) {
    await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="1024">${bg}${shapes}</svg>`)).png().toFile(file);
    const got = await Promise.all((await cutSheet(file, names, rowsOf(5))).map(async c => `${c.name}${(await sharp(c.png).metadata()).width}`)), want = names.map((n, i) => n + size[i]);
    if (got.join() !== want.join()) { console.log(`GAGAL pemotong gambar: ${got.join(' ')}, seharusnya ${want.join(' ')}`); return 1; }
  }
  console.log('ok    pemotong gambar');
  return 0;
}

/** every Lucide icon must stay a valid picture in both icon styles */
async function testIcons() {
  const React = require('react'), { renderToStaticMarkup } = require('react-dom/server'), LU = require('react-icons/lu'), { duo } = require('../engine/draw');
  const broken = Object.keys(LU).filter(n => n.startsWith('Lu')).filter(n => {
    const svg = duo(renderToStaticMarkup(React.createElement(LU[n], { size: 256, color: '#000' })), 'abcdef');
    return svg.match(/<[a-z]+\b[^>]*>/g).some(tag => { const names = [...tag.matchAll(/\s([\w-]+)=/g)].map(m => m[1]); return new Set(names).size < names.length; });
  });
  if (broken.length) { console.log(`GAGAL ikon duotone rusak: ${broken.join(', ')}`); return 1; }
  console.log('ok    semua ikon Lucide');
  return 0;
}

async function test() {
  const all = layouts(), slides = all.map(l => l.slide);
  let bad = 0;
  for (const design of listDesigns()) {
    const r = await sampleDeck(slides, design, `test/${design}.pptx`), n = r.warnings.length + r.missing.length;
    console.log(`${n ? 'GAGAL' : 'ok   '} ${design}: ${all.length} layout`);
    report(r); bad += n;
  }
  const used = new Set(slides.flatMap(s => (s.columns || []).flatMap(c => c.blocks.map(b => b.type))));
  for (const b of Object.keys(BLOCKS)) if (!used.has(b)) { console.log(`GAGAL blok "${b}" belum punya contoh di layouts/`); bad++; }
  bad += await testCutter() + await testIcons();
  if (bad) process.exitCode = 1;
}

async function gallery() {
  const { toPictures, overview } = require('../engine/render'), sharp = require('sharp'), docs = path.join(ROOT, 'docs'), all = layouts();
  const names = listDesigns().sort((a, b) => (b === DEFAULT_DESIGN) - (a === DEFAULT_DESIGN) || a.localeCompare(b));
  const preview = (dir, n) => path.join(ROOT, dir, n, 'preview.jpg');
  const only = list => { const r = opt.only ? list.filter(n => opt.only.split(',').includes(n)) : list; if (!r.length) throw new Error(`"${opt.only}" tidak ada`); return r; };
  if (opt.only && !args[0]) throw new Error('--only dipakai bersama layouts atau designs');

  if (args[0] !== 'designs') {
    const pick = only(all.map(l => l.name)), file = path.join(TMP, 'layouts.pptx');
    report(await sampleDeck(all.filter(l => pick.includes(l.name)).map(l => l.slide), DEFAULT_DESIGN, 'layouts.pptx'));
    const p = toPictures(file, path.join(TMP, 'layouts'));
    for (let i = 0; i < pick.length; i++) await sharp(p.slides[i]).resize(960).jpeg({ quality: 84 }).toFile(preview('layouts', pick[i]));
    const have = all.map(l => l.name).filter(n => fs.existsSync(preview('layouts', n)));
    await overview(have.map(n => preview('layouts', n)), path.join(docs, 'galeri-layout.jpg'), { captions: have });
    console.log(`layout: ${pick.join(', ')}`);
  }
  if (args[0] !== 'layouts') {
    const pages = ['sampul', 'ringkasan', 'alur-per-pihak'].map(n => all.find(l => l.name === n).slide), w = 560;
    for (const n of only(names)) {
      await sampleDeck(pages, n, `designs/${n}.pptx`);
      await overview(toPictures(path.join(TMP, 'designs', n + '.pptx'), path.join(TMP, 'designs', n)).slides, preview('designs', n), { cols: 3, w });
      console.log(`design: ${n}`);
    }
    const have = names.filter(n => fs.existsSync(preview('designs', n)));   // the overview shows the middle slide of each preview
    const mid = await Promise.all(have.map(n => sharp(preview('designs', n)).extract({ left: w + 20, top: 10, width: w, height: w * 9 / 16 }).toBuffer()));
    await overview(mid, path.join(docs, 'galeri-design.jpg'), { captions: have });
  }
  const cell = l => `<b>${l.name}</b><br>${l.use}<br><a href="../layouts/${l.name}/slide.json"><img src="../layouts/${l.name}/preview.jpg" width="420"></a>`;
  let md = '# Galeri\n\nDibuat otomatis oleh `npm run gallery`. Klik gambar layout untuk melihat isiannya.\n\n## Layout\n', g = '';
  const groups = {}; all.forEach(l => (groups[l.group] = groups[l.group] || []).push(l));
  for (const [k, ls] of Object.entries(groups)) {
    md += `\n### ${k.replace(/^\d+ /, '').replace(/^./, c => c.toUpperCase())}\n\n<table>\n`;
    for (let i = 0; i < ls.length; i += 2) md += `<tr>${ls.slice(i, i + 2).map(l => `<td valign="top">${cell(l)}</td>`).join('')}</tr>\n`;
    md += '</table>\n';
  }
  md += '\n## Design\n';
  for (const n of names) { const d = loadDesign(n); md += `\n### ${n}\n\n${d.about}. Status: ${d.status}.\n\n![${n}](../designs/${n}/preview.jpg)\n`; }
  fs.writeFileSync(path.join(docs, 'galeri.md'), md);
}

const run = { list, new: create, build, image, test, gallery }[cmd];
if (!run) { console.log(HELP); process.exit(cmd ? 2 : 0); }
Promise.resolve().then(run).catch(e => { console.error('gagal: ' + e.message); process.exit(1); });
