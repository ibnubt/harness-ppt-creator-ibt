// Text is measured with PowerPoint's own Aptos files, so what fits here also fits in PowerPoint.
const fs = require('fs'), path = require('path'), opentype = require('opentype.js');
const { GRID, MIN_BODY } = require('./tokens');

const FONT_DIRS = [process.env.DECK_FONT_DIR, '/Applications/Microsoft PowerPoint.app/Contents/Resources/DFonts'].filter(Boolean);
function loadFont(file) {
  for (const d of FONT_DIRS) {
    const f = path.join(d, file);
    if (fs.existsSync(f)) { const b = fs.readFileSync(f); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
  }
  throw new Error(`font ${file} tidak ditemukan. Pasang Microsoft PowerPoint (macOS), atau isi DECK_FONT_DIR dengan folder berisi Aptos.ttf, Aptos-SemiBold.ttf, Aptos-Bold.ttf, dan Aptos-Italic.ttf`);
}
let FONT;
const fonts = () => (FONT = FONT || { r: loadFont('Aptos.ttf'), sb: loadFont('Aptos-SemiBold.ttf'), b: loadFont('Aptos-Bold.ttf') });

/** width of a text in inches. weight: 'r' | 'sb' | 'b' */
const widthOf = (t, sz, wt = 'r') => fonts()[wt].getAdvanceWidth(String(t), sz) / 72;

/** lines needed by runs [{t, wt}] in a box of width w */
function linesOf(runs, sz, w) {
  let n = 1, cur = 0;
  const lim = w * 0.97;
  for (const r of runs) String(r.t).split('\n').forEach((para, pi) => {
    if (pi > 0) { n++; cur = 0; }
    for (const word of para.split(/(\s+)/)) {
      if (!word) continue;
      const ww = widthOf(word, sz, r.wt);
      if (/^\s+$/.test(word)) { if (cur) cur += ww; continue; }
      if (cur && cur + ww > lim) { n++; cur = ww; } else cur += ww;
    }
  });
  return n;
}

/** "plain **bold** plain" -> runs; an array of runs {t, b, c} passes through */
function parse(str, highlight) {
  if (Array.isArray(str)) return str;
  return String(str).split(/(\*\*[^*]+\*\*)/).filter(Boolean)
    .map(p => (/^\*\*.*\*\*$/.test(p) ? { t: p.slice(2, -2), b: true, c: highlight } : { t: p }));
}

module.exports = kit => {
  const lineH = (sz, ls = 1.1) => sz * 1.2 * ls / 72;
  const heightOf = (content, w, sz, wt = 'r', ls = 1.1) => linesOf(parse(content).map(r => ({ ...r, wt: r.b ? 'b' : wt })), sz, w) * lineH(sz, ls);

  /** Put text in a box. The size comes from a TYPE name (q.type); it shrinks to the smallest size of that type and
   *  is reported when it still does not fit. Returns the height used.
   *  q: type, sz (overrides the size), wt ('r'|'sb'|'b'), c, hl (highlight colour), al, va, ls, cs, one (one line),
   *     max (lines), tr (transparency), small (allowed under MIN_BODY), ov (no overlap check), quiet (never reported) */
  function text(s, content, x, y, w, h, q = {}) {
    if (content === undefined || content === null || content === '') return 0;
    const { pal } = kit;
    const runs = parse(content, q.hl || pal.accent).map(r => ({ ...r, wt: r.b ? 'b' : (q.wt || 'r') }));
    const [size, min] = kit.type[q.type] || [q.sz || 12, q.sz || 12], ls = q.ls || 1.1;
    let sz = q.sz || size;
    const fits = (z, f = 1) => { const n = linesOf(runs, z, q.one ? w * f : w); return (q.one ? n === 1 : true) && (!q.max || n <= q.max) && n * lineH(z, ls) <= h + 0.02; };
    while (sz > min && !fits(sz, 0.97)) sz -= 0.5;   // keep 3% spare: PowerPoint sets a line slightly wider than measured
    const plain = runs.map(r => r.t).join('');
    if (q.quiet) { /* a placeholder: shown, never reported */ } else if (!fits(sz)) kit.warn('muat', `"${plain.slice(0, 60)}" terlalu panjang untuk kotaknya (${w.toFixed(1)}×${h.toFixed(2)} in, ${sz} pt): singkat kalimatnya`);
    else if (sz < MIN_BODY && !q.small && q.type !== 'label') kit.warn('kecil', `"${plain.slice(0, 60)}" turun ke ${sz} pt (batas ${MIN_BODY} pt): singkat kalimatnya`);

    const n = linesOf(runs, sz, w), eh = n * lineH(sz, ls);
    const ew = n === 1 ? Math.min(w, runs.reduce((a, r) => a + widthOf(r.t, sz, r.wt), 0)) : w;
    const ex = q.al === 'center' ? x + (w - ew) / 2 : q.al === 'right' ? x + w - ew : x;
    const ey = q.va === 'middle' ? y + (h - eh) / 2 : q.va === 'bottom' ? y + h - eh : y;
    kit.placed({ t: plain.slice(0, 40), x: ex, y: ey, w: ew, h: eh, free: !!q.ov });
    if (!q.quiet) kit.texts.push(plain);

    s.addText(runs.map(r => ({
      text: r.t,
      options: { fontFace: r.wt === 'sb' ? kit.fonts.semibold : kit.fonts.regular, bold: r.wt === 'b', italic: false, fontSize: sz, color: r.c || q.c || pal.ink, charSpacing: q.cs, ...(q.tr ? { transparency: q.tr } : {}) },
    })), { x, y, w, h, margin: 0, align: q.al || 'left', valign: q.va || 'top', lineSpacingMultiple: ls, fit: 'none', ...(q.one ? { wrap: false } : {}) });
    return n * lineH(sz, ls);
  }
  /** the small capitals label above a card */
  const label = (s, t, x, y, w, c) => text(s, String(t).toUpperCase(), x, y, w, 0.24, { type: 'label', wt: 'b', c: c || kit.pal.accent, cs: 1, one: true });

  return { text, label, heightOf, widthOf, linesOf, parse };
};
