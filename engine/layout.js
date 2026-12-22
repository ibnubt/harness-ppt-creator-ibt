// Where the blocks of a content slide go, worked out from their content.
// A block may export prefer(kit, b, H) -> the width it wants (inches) and need(kit, b, w) -> the height its content
// needs inside its card at width w. A block without one takes whatever room is left (diagrams, charts, swimlanes).
// Whatever the deck sets itself (w on a column, h on a block) is kept.
const { CW, gapX, gapY, pad, labelRow } = require('./tokens').GRID;

const SIDE_FIRST = new Set(['kpis']), SIDE_LAST = new Set(['lead', 'picture']);
const WIDE = new Set(['arch', 'lanes', 'schedule', 'phases', 'timeline', 'tree', 'compare', 'stat', 'hub']);   // never side by side with another block

/** slide.blocks without columns: key numbers on the left, the main content in the middle, picture and lead on the right */
function arrange(blocks) {
  const first = blocks.filter(b => SIDE_FIRST.has(b.type)), last = blocks.filter(b => SIDE_LAST.has(b.type));
  const main = blocks.filter(b => !first.includes(b) && !last.includes(b));
  if (!main.length) return [...first, ...last].map(b => ({ blocks: [b] }));
  const narrow = main.every(b => !WIDE.has(b.type) && !(b.type === 'table' && (b.columns || []).length >= 4));
  const middle = !first.length && !last.length && main.length === 2 && narrow ? main.map(b => ({ blocks: [b] })) : [{ blocks: main }];
  return [...(first.length ? [{ blocks: first }] : []), ...middle, ...(last.length ? [{ blocks: last }] : [])];
}

const chrome = b => (b.title ? labelRow : pad) + pad;   // card top and bottom around the content

/** column widths in inches */
function widths(kit, cols, H) {
  const free = CW - gapX * (cols.length - 1);
  if (cols.some(k => k.w)) { const sum = cols.reduce((a, k) => a + (k.w || 1), 0); return cols.map(k => free * (k.w || 1) / sum); }
  const pref = cols.map(k => {
    const ws = (k.blocks || []).map(b => { const d = kit.defOf(b); return d && d.prefer ? d.prefer(kit, b, H) : null; }).filter(v => v != null);
    return ws.length ? Math.max(...ws) : null;
  });
  const flex = pref.filter(p => p == null).length, fixed = pref.reduce((a, p) => a + (p || 0), 0);
  if (!flex) return pref.map(p => free * p / fixed);
  const room = Math.max(free - fixed, flex * Math.min(4, free * 0.4)), k = fixed ? Math.min(1, (free - room) / fixed) : 1;
  return pref.map(p => (p == null ? room / flex : p * k));
}

/** block heights in inches for one column of width w and height H (gaps not included) */
function heights(kit, blocks, w, H) {
  const free = H - gapY * (blocks.length - 1);
  if (blocks.some(b => b.h) || blocks.length === 1) { const sum = blocks.reduce((a, b) => a + (b.h || 1), 0); return blocks.map(b => free * (b.h || 1) / sum); }
  const need = blocks.map(b => {
    const d = kit.defOf(b);
    if (!d || !d.need) return null;
    const bare = d.bare && d.bare(b);
    return d.need(kit, b, bare ? w : w - pad * 2) + (bare ? 0 : chrome(b));
  });
  const flex = need.filter(v => v == null).length, fixed = need.reduce((a, v) => a + (v || 0), 0);
  const share = flex ? Math.max((free - fixed) / flex, free * 0.3) : 0, all = need.map(v => (v == null ? share : v)), sum = all.reduce((a, v) => a + v, 0);
  return all.map(v => free * v / sum);
}

/** columns of tiles for n items in a box w wide and h high. Few points read best as a list, or as one row when the
 *  box is very wide; many points go into an even grid. Never one tile alone on the last row. */
function tileCols(n, w, h = Infinity) {
  const row = Math.max(1, Math.floor((w + 0.1) / 2.9));   // tiles of at least ~2.8 in side by side
  let c;
  if (n <= 3) c = w >= n * 3.4 ? n : 1;
  else if (n === 4) c = w >= 11.2 ? 4 : w >= 6.2 ? 2 : 1;
  else if (n === 5) c = w >= 9 ? 3 : 1;
  else if (n === 6) c = w >= 8.4 ? 3 : w >= 5.6 ? 2 : 1;
  else if (n <= 8) c = w >= 11.2 ? 4 : w >= 5.6 ? 2 : 1;
  else c = w >= 8.4 ? 3 : 2;
  while (c < Math.min(row, n) && Math.ceil(n / c) * 0.62 > h) c++;   // too many rows for the height
  while (c > 2 && n % c === 1) c--;
  return Math.max(1, Math.min(c, n, 4));
}

module.exports = { arrange, widths, heights, tileCols, WIDE };
