// buildDeck(deck, { dir, out, design }) -> writes the .pptx and returns { slides, warnings, missing }
const fs = require('fs'), path = require('path'), pptxgen = require('pptxgenjs');
const { GRID, COLORS, FONTS, TYPE, MIN_BODY } = require('./tokens');
const { checkPlacement, checkDeck, checkWriting } = require('./check');

const ROOT = path.join(__dirname, '..');
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { throw new Error(`${path.relative(process.cwd(), f)}: ${e.message}`); } };
const loadAll = dir => Object.fromEntries(fs.readdirSync(path.join(__dirname, dir)).filter(f => f.endsWith('.js')).sort().map(f => [f.slice(0, -3), require(path.join(__dirname, dir, f))]));
const PAGES = loadAll('pages'), BLOCKS = loadAll('blocks');   // a new file in either folder is picked up by itself

const listDirs = (dir, file) => fs.readdirSync(path.join(ROOT, dir)).filter(n => fs.existsSync(path.join(ROOT, dir, n, file))).sort();
const listDesigns = () => listDirs('designs', 'design.json');
function loadDesign(name) {
  const dir = path.join(ROOT, 'designs', String(name));
  if (!fs.existsSync(path.join(dir, 'design.json'))) throw new Error(`design "${name}" tidak ada. Pilihan: ${listDesigns().join(', ')}`);
  return { name, ...readJson(path.join(dir, 'design.json')), dir };
}
/** deck.brand: the name of a folder in brands/, or { left, right, leftHeight, rightHeight } with files in the deck folder */
function loadBrand(brand, deckDir) {
  if (!brand) return {};
  const named = typeof brand === 'string', dir = named ? path.join(ROOT, 'brands', brand) : deckDir;
  if (named && !fs.existsSync(path.join(dir, 'brand.json'))) throw new Error(`brand "${brand}" tidak ada: buat brands/${brand}/brand.json`);
  const b = named ? readJson(path.join(dir, 'brand.json')) : brand, out = { leftHeight: b.leftHeight || 0.34, rightHeight: b.rightHeight || 0.44 };
  for (const side of ['left', 'right']) if (b[side]) {
    out[side] = path.resolve(dir, b[side]);
    if (!fs.existsSync(out[side])) throw new Error(`logo tidak ditemukan: ${out[side]}`);
  }
  return out;
}

const COMMON = { page: ['page', 'notes', 'background'], block: ['type', 'title', 'icon', 'h'] };
function checkFields(kit, what, def, obj, common) {
  const unknown = Object.keys(obj).filter(k => !(k in def.fields) && !common.includes(k));
  if (unknown.length) kit.warn('isian', `${what}: "${unknown.join('", "')}" tidak dikenal. Yang ada: ${[...Object.keys(def.fields), ...common.slice(1)].join(', ')}`);
}

async function buildDeck(deck, o) {
  const design = loadDesign(o.design || deck.design), dir = path.resolve(o.dir), warnings = [], boxes = {};
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = deck.title || '';
  pres.author = deck.author || '';
  pres.theme = { headFontFace: FONTS.regular, bodyFontFace: FONTS.regular };

  let no = 0, area = null;
  const kit = {
    pres, deck, design, dir, MIN_BODY, fonts: FONTS, assets: path.join(ROOT, 'assets'), cache: path.join(dir, '.cache'), brand: loadBrand(deck.brand, dir),
    pal: { ...COLORS, ...design.colors }, type: { ...TYPE, ...design.type },
    texts: [], missing: new Set(),
    warn: (kind, m) => { warnings.push(`s${no} ${kind}: ${m}`); },
    clip: (arr, max, what) => { if ((arr || []).length > max) kit.warn('jumlah', `${arr.length} ${what}, yang muat hanya ${max}; sisanya tidak digambar`); return (arr || []).slice(0, max); },
    placed: b => { (boxes[no] = boxes[no] || []).push({ ...b, area }); },
    within: async (box, draw) => { area = box; try { await draw(); } finally { area = null; } },
    blockOf: b => { const d = BLOCKS[b.type]; if (!d) kit.warn('isian', `blok "${b.type}" tidak ada. Pilihan: ${Object.keys(BLOCKS).join(', ')}`); else checkFields(kit, `blok ${b.type}`, d, b, COMMON.block); return d; },
    newSlide: c => { const s = pres.addSlide(); s.addNotes(c.notes || ''); return s; },
  };
  fs.mkdirSync(kit.cache, { recursive: true });
  for (const m of ['text', 'draw', 'frame']) Object.assign(kit, require('./' + m)(kit));

  for (const c of deck.slides || []) {
    no++;
    const page = PAGES[c.page];
    if (!page) { kit.warn('isian', `halaman "${c.page}" tidak ada. Pilihan: ${Object.keys(PAGES).join(', ')}`); continue; }
    checkFields(kit, `halaman ${c.page}`, page, c, COMMON.page);
    kit.background = (c.background && kit.findPic(c.background)) || path.join(design.dir, design.background || 'bg.jpg');
    await page.draw(kit, c);
  }
  warnings.push(...checkPlacement(boxes), ...(o.sampler ? [] : checkDeck(deck.slides || [])), ...checkWriting(kit.texts, deck.lang || 'id'));
  fs.mkdirSync(path.dirname(o.out), { recursive: true });
  await pres.writeFile({ fileName: o.out });
  return { slides: no, warnings, missing: [...kit.missing], design: design.name };
}
module.exports = { buildDeck, loadDesign, listDesigns, listDirs, readJson, PAGES, BLOCKS, ROOT, GRID };
