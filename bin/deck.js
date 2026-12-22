#!/usr/bin/env node
// Commands: list | new | build | gallery | test. Run without arguments for help.
const fs = require('fs'), path = require('path');
const { buildDeck, loadDesign, listDesigns, listDirs, readJson, PAGES, BLOCKS, ROOT } = require('../engine');

const HELP = `node bin/deck.js <perintah>

  list                          daftar layout, design, dan blok beserta isiannya
  new <folder> [pilihan]        mulai deck baru: kerangka kosong untuk diisi
      --design biru-kristal     --brand contoh     --title "Judul deck"
      --from sampul,ringkasan   salin contoh layout (isinya harus diganti semua)
  build <folder> [pilihan]      buat gambar yang belum ada, PowerPoint, PDF, gambar slide,
                                lalu pemeriksaan audiens oleh pembaca baru
      --fast                    PowerPoint saja, untuk cek cepat
      --no-image                jangan membuat gambar      --no-check   lewati pemeriksaan audiens
      --design biru-langit      coba design lain tanpa mengubah deck.json
  periksa <folder> [--manual]   pemeriksaan audiens saja, dari gambar slide build terakhir
  image <folder> [pilihan]      gambar semua { "gen": ... } di deck.json dan isi images.json (perlu OPENAI_API_KEY)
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
  else if (['--fast', '--prompt', '--no-image', '--no-check', '--manual'].includes(rest[i])) opt[rest[i].slice(2)] = true;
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
  const design = opt.design || DEFAULT_DESIGN; loadDesign(design);
  const title = opt.title || path.basename(dir), all = Object.fromEntries(layouts().map(l => [l.name, l]));
  const names = opt.from ? opt.from.split(',').map(s => s.trim()) : [], bad = names.filter(n => !all[n]);
  if (bad.length) throw new Error(`layout tidak ada: ${bad.join(', ')}. Lihat: node bin/deck.js list`);
  // without --from: an empty frame. Every "isi: ..." is reported until it is filled in.
  const frame = [
    { page: 'cover', kicker: 'isi: jenis dokumen', title: ['isi: judul baris 1', 'isi: baris 2'], subtitle: 'isi: untuk siapa', meta: 'isi: kota, bulan tahun', art: { gen: 'isi: 2-4 benda yang menggambarkan topik deck, dalam bahasa Inggris' } },
    { page: 'content', title: ['isi: judul yang menyebut pesan', 'isi: baris 2'], message: 'isi: satu kalimat yang harus ditangkap audiens', blocks: [], notes: '' },
    { page: 'closing', title: 'Terima Kasih', contacts: [] },
  ];
  const deck = { title, lang: 'id', audience: 'isi: siapa yang menonton, mis. manajer operasional klien', purpose: 'isi: apa yang harus diputuskan atau dilakukan audiens setelah presentasi', known: [], design, brand: opt.brand || 'contoh', tagline: title, footer: { left: title, right: '' }, slides: names.length ? names.map(n => ({ ...all[n].slide, notes: '' })) : frame };
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(deck, null, 1) + '\n');
  console.log(`${rel(file)} dibuat, ${deck.slides.length} slide. Isi semua "isi: ...", lalu: node bin/deck.js build ${args[0]} --fast`);
}

function report(r) {
  r.warnings.forEach(w => console.log('  ' + w));
  if (r.missing.length) console.log('  gambar tidak ditemukan: ' + r.missing.join(', '));
}
/** what is still left before the deck can be shown */
function status(r, folder, aud) {
  const { settings } = require('../engine/openai'), todo = [];
  if (r.warnings.length) todo.push(`${r.warnings.length} peringatan di atas`);
  if (r.ungen.length) todo.push(`${r.ungen.length} gambar belum dibuat (${r.ungen.join(', ')}). ` + (settings().key ? `Jalankan: node bin/deck.js build ${folder}` : 'OPENAI_API_KEY belum diisi: salin .env.example menjadi .env dan isi key-nya, atau pakai node bin/deck.js image <folder> --prompt'));
  if (r.missing.length) todo.push(`${r.missing.length} gambar tidak ditemukan di folder deck`);
  if (r.generic.length) todo.push(`${r.generic.length} gambar contoh layout (${r.generic.map(f => path.basename(f, '.png')).join(', ')}) tidak dipakai di deck klien. Ganti dengan { "gen": "..." } sesuai isi slide`);
  if (!aud) todo.push(`belum diperiksa pembaca baru. Jalankan build tanpa --fast`);
  else if (aud.state === 'tugas') todo.push(`pemeriksaan audiens menunggu pembaca baru: ikuti ${rel(aud.file)}`);
  else if (aud.state === 'usang') todo.push('pemeriksaan audiens terakhir dibuat untuk isi yang lama. Jalankan build tanpa --fast');
  else if (aud.bad) todo.push(`${aud.bad} slide membingungkan pembaca baru: ${rel(aud.file)}`);
  console.log(`\nSTATUS: ${todo.length ? 'BELUM SIAP' : 'SIAP'}${todo.length ? '' : '. Tidak ada peringatan, semua gambar ada, dan pembaca baru menangkap semua slide'}`);
  todo.forEach(t => console.log('  - ' + t));
}
async function makeMissing(deck, dir, names) {
  const { makeImages, gensOf } = require('../engine/images'), want = gensOf(deck).filter(g => names.includes(g.name));
  console.log(`Membuat ${want.length} gambar sesuai isi slide`);
  await makeImages({ style: deck.imageStyle || 'isometrik', illustrations: want }, dir);
}
async function build() {
  let dir = deckDir(args[0]), file = path.join(dir, 'deck.json');
  if (dir.endsWith('.json')) { file = dir; dir = path.dirname(dir); }
  if (!fs.existsSync(file)) throw new Error(`${rel(file)} tidak ada`);
  const deck = readJson(file), name = String(deck.title || path.basename(dir)).replace(/[/\\:*?"<>|]/g, '-') + (opt.design ? ` (${opt.design})` : '');
  const out = path.join(dir, 'out', name + '.pptx'), { settings } = require('../engine/openai'), { checkAudience, lastCheck } = require('../engine/review');
  let r = await buildDeck(deck, { dir, out, design: opt.design });
  if (!opt.fast && !opt['no-image'] && r.ungen.length && settings().key) {
    await makeMissing(deck, dir, r.ungen);
    r = await buildDeck(deck, { dir, out, design: opt.design });
  }
  report(r);
  console.log(`${rel(out)}: ${r.slides} slide, ${r.warnings.length} peringatan, ${r.ungen.length} gambar belum dibuat, design ${r.design}`);
  if (opt.fast) { const last = lastCheck(deck, dir); return status(r, args[0], last && (last.current ? { state: last.bad ? 'bingung' : 'jelas', bad: last.bad, file: path.join(dir, 'out', 'periksa-audiens.md') } : { state: 'usang' })); }
  const { toPictures, overview } = require('../engine/render'), p = toPictures(out, path.join(dir, 'out', 'preview'));
  fs.renameSync(p.pdf, out.replace(/\.pptx$/, '.pdf'));
  await overview(p.slides, path.join(dir, 'out', 'overview.jpg'));
  console.log(`${rel(path.join(dir, 'out', 'overview.jpg'))}: semua slide dalam satu gambar`);
  let aud = null;
  if (!opt['no-check']) {
    aud = await checkAudience(deck, p.slides, dir, { manual: opt.manual });
    aud.warnings.forEach(w => console.log('  ' + w));
    r.warnings.push(...aud.warnings);
    if (aud.file) console.log(`${rel(aud.file)}: ${aud.state === 'tugas' ? 'tugas untuk pembaca baru (belum ada OPENAI_API_KEY)' : 'hasil pemeriksaan audiens'}`);
  }
  status(r, args[0], aud);
}

/** the audience check alone, on the slide pictures of the last full build */
async function periksa() {
  const dir = deckDir(args[0]), deck = readJson(path.join(dir, 'deck.json')), pv = path.join(dir, 'out', 'preview');
  const pics = fs.existsSync(pv) ? fs.readdirSync(pv).filter(f => /^slide-\d+\.jpg$/.test(f)).sort().map(f => path.join(pv, f)) : [];
  if (!pics.length) throw new Error(`belum ada gambar slide. Jalankan dulu: node bin/deck.js build ${args[0]}`);
  const aud = await require('../engine/review').checkAudience(deck, pics, dir, { manual: opt.manual });
  aud.warnings.forEach(w => console.log('  ' + w));
  console.log(aud.state === 'tugas' ? `Tugas untuk pembaca baru: ${rel(aud.file)}` : `${rel(aud.file)}: ${aud.bad} slide membingungkan, ${aud.unsure} tertangkap sebagian`);
}

/** draws every { gen } in deck.json, plus whatever images.json lists */
async function image() {
  const { makeImages, gensOf } = require('../engine/images'), dir = deckDir(args[0]), file = path.join(dir, 'images.json'), deckFile = path.join(dir, 'deck.json');
  const spec = fs.existsSync(file) ? readJson(file) : {}, deck = fs.existsSync(deckFile) ? readJson(deckFile) : {}, listed = new Set((spec.illustrations || []).map(i => i.name));
  const ill = [...(spec.illustrations || []), ...gensOf(deck).filter(g => !listed.has(g.name))];
  if (!ill.length && !(spec.backgrounds || []).length) throw new Error(`tidak ada gambar yang diminta: tulis { "gen": "..." } di deck.json, atau buat ${rel(file)}. Lihat docs/membuat-gambar.md`);
  await makeImages({ ...spec, style: spec.style || deck.imageStyle || 'isometrik', illustrations: ill }, dir, { redo: opt.redo ? opt.redo.split(',') : [], promptOnly: opt.prompt });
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

/** the audience check: rules on deck.json, the API route against a local stand-in server, and the manual route */
async function testReview() {
  const { textChecks, checkAudience } = require('../engine/review'), sharp = require('sharp'), http = require('http');
  let bad = 0;
  const fail = m => { console.log('GAGAL pemeriksaan audiens: ' + m); bad++; };
  const w = textChecks({ known: ['ABC'], slides: [
    { page: 'content', title: ['Kerangka Acuan Kerja (KAK)', 'dan ABC'], message: 'x', blocks: [] },
    { page: 'content', title: ['KAK dan SLA', 'judul'], blocks: [{ type: 'text', text: Array(120).fill('kata').join(' ') }] },
  ] });
  const acr = (w.find(t => /singkatan/.test(t)) || '').split(' belum')[0];
  if (acr !== 'deck singkatan: SLA (s2)') fail('singkatan: ' + acr);
  if (!w.some(t => /pesan: s2 /.test(t))) fail('pesan tanpa message tidak dilaporkan');
  if (!w.some(t => /^s2 padat/.test(t))) fail('slide padat tidak dilaporkan');

  const dir = path.join(TMP, 'test', 'audiens'), pv = path.join(dir, 'out', 'preview'), deck = { title: 'Uji', purpose: 'setuju uji coba', slides: [{ page: 'cover', title: ['A', 'B'] }, { page: 'content', title: ['Satu', 'Dua'], message: 'pesan satu' }, { page: 'content', title: ['Tiga', 'Empat'], message: 'pesan dua' }] };
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(pv, { recursive: true });
  const pics = [];
  for (let i = 1; i <= 3; i++) { const f = path.join(pv, `slide-0${i}.jpg`); await sharp({ create: { width: 64, height: 36, channels: 3, background: '#fff' } }).jpeg().toFile(f); pics.push(f); }
  const answers = {
    bacaan_slide: { slides: [1, 2, 3].map(no => ({ no, captured: no === 3 ? 'tidak jelas' : 'pesan ' + no, look_first: 'judul', confusing: no === 3 ? ['angka tanpa satuan'] : [], unknown_terms: [], clarity: no === 3 ? 2 : 5 })) },
    kesan_deck: { about: 'uji', ask: 'setuju uji coba', remember: ['a', 'b', 'c'], most_confusing: '' },
    cocok_pesan: { slides: [{ no: 1, match: 'sama', fix: '' }, { no: 2, match: 'sama', fix: '' }, { no: 3, match: 'beda', fix: 'Tulis satuan angkanya' }], deck: { match: 'sama', fix: '' } },
  };
  const seen = [], server = http.createServer((req, res) => {
    let body = ''; req.on('data', d => (body += d)).on('end', () => {
      const j = JSON.parse(body), name = j.response_format.json_schema.name;
      seen.push({ name, images: JSON.stringify(j.messages).split('"type":"image_url"').length - 1, model: j.model, auth: req.headers.authorization });
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(answers[name]) } }] }));
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const keep = { ...process.env };
  Object.assign(process.env, { OPENAI_API_KEY: 'uji', OPENAI_BASE_URL: `http://127.0.0.1:${server.address().port}/v1`, OPENAI_REVIEW_MODEL: 'model-uji' });
  try {
    const r = await checkAudience(deck, pics, dir, { log: () => {} });
    if (seen.map(x => x.name).join() !== 'bacaan_slide,kesan_deck,cocok_pesan' || seen[0].images !== 3 || seen[2].images !== 0 || seen[0].model !== 'model-uji' || seen[0].auth !== 'Bearer uji') fail('permintaan ke API tidak sesuai: ' + JSON.stringify(seen));
    if (r.bad !== 1 || !r.warnings.some(t => /^s3 audiens/.test(t)) || !/Tulis satuan angkanya/.test(fs.readFileSync(r.file, 'utf8'))) fail('hasil jalur API: ' + JSON.stringify(r));
    delete process.env.OPENAI_API_KEY;
    const t = await checkAudience(deck, pics, dir, { log: () => {}, manual: true });
    if (t.state !== 'tugas' || !fs.existsSync(t.file)) fail('jalur manual tidak menulis tugas');
    fs.writeFileSync(path.join(dir, 'out', 'periksa', 'jawaban.json'), JSON.stringify({ ...answers.bacaan_slide, deck: answers.kesan_deck }));
    const m = await checkAudience(deck, pics, dir, { log: () => {}, manual: true });
    if (m.state !== 'bingung' || m.bad !== 1) fail('jalur manual tidak membaca jawaban.json: ' + JSON.stringify(m));
  } finally { server.close(); for (const k of Object.keys(process.env)) if (!(k in keep)) delete process.env[k]; Object.assign(process.env, keep); }
  if (!bad) console.log('ok    pemeriksaan audiens');
  return bad;
}

async function test() {
  const all = layouts(), slides = all.map(l => l.slide);
  let bad = 0;
  for (const design of listDesigns()) {
    const r = await sampleDeck(slides, design, `test/${design}.pptx`), n = r.warnings.length + r.missing.length + r.ungen.length;
    console.log(`${n ? 'GAGAL' : 'ok   '} ${design}: ${all.length} layout`);
    report(r); bad += n;
  }
  const used = new Set(slides.flatMap(s => [...(s.blocks || []), ...(s.columns || []).flatMap(c => c.blocks)].map(b => b.type)));
  for (const b of Object.keys(BLOCKS)) if (!used.has(b)) { console.log(`GAGAL blok "${b}" belum punya contoh di layouts/`); bad++; }
  bad += await testCutter() + await testIcons() + await testReview();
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

const run = { list, new: create, build, periksa, image, test, gallery }[cmd];
if (!run) { console.log(HELP); process.exit(cmd ? 2 : 0); }
Promise.resolve().then(run).catch(e => { console.error('gagal: ' + e.message); process.exit(1); });
