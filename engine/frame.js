// What every slide shares: background, logos, tagline, title, footer and the takeaway bar.
const sharp = require('sharp');
const { GRID } = require('./tokens');
const { W, H, L, R, CW, barY, barH } = GRID;

module.exports = kit => {
  const { pal, deck, brand } = kit;

  const background = s => { s.background = { color: 'FFFFFF' }; s.addImage({ path: kit.background, x: 0, y: 0, w: W, h: H }); };
  const logoSize = async (file, h) => { const m = await sharp(file).metadata(); return { w: h * m.width / m.height, h }; };

  /** brand logos in the top corners: original files, only resized */
  async function logos(s) {
    const mid = 0.425;   // both logos are centred on this line
    if (brand.left) { const z = await logoSize(brand.left, brand.leftHeight); s.addImage({ path: brand.left, x: 0.34, y: mid - z.h / 2, ...z }); }
    if (brand.right) { const z = await logoSize(brand.right, brand.rightHeight); s.addImage({ path: brand.right, x: W - 0.34 - z.w, y: mid - z.h / 2, ...z }); }
  }
  /** deck.tagline: a short line under the right logo */
  async function tagline(s) {
    if (!deck.tagline) return;
    const runs = [{ t: deck.tagline, wt: 'sb' }], n = kit.linesOf(runs, 10.5, 1.95);
    let w = 1.95;
    while (w > 1.0 && kit.linesOf(runs, 10.5, w - 0.05) === n) w -= 0.05;   // the narrowest box with the same number of lines
    const x = W - 0.34 - w, y = 0.8;
    await kit.glow(s, W - 2.65, y - 0.25, 2.55, 1.2, 0.85);
    const h = kit.text(s, deck.tagline, x, y, w, 0.72, { sz: 10.5, small: true, wt: 'sb', c: pal.navy, al: 'right', ls: 1.05, max: 3 });
    kit.accentBar(s, x + w - 0.42, y + h + 0.08, 0.42, 0.035);
  }
  function title(s, c, w = W - L - 2.6) {
    const [a, b] = [].concat(c.title || []);
    kit.text(s, a, L, 0.9, w, 0.48, { type: 'title', wt: 'b', c: pal.navy, one: true });
    kit.text(s, b, L, 1.36, w, 0.48, { type: 'title', wt: 'b', c: pal.accent, one: true });
    kit.text(s, c.subtitle, L, 1.86, w, 0.5, { type: 'subtitle', c: pal.muted, max: 2 });
  }
  /** design.footer: 'soft' a light wave · 'line' a hairline */
  async function footer(s) {
    if (kit.design.footer === 'line') kit.hline(s, L, 7.0, CW, 'D5DEEA');
    else {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2667" height="240"><defs>
<linearGradient id="m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#${pal.blue}"/><stop offset="1" stop-color="#${pal.accent}"/></linearGradient></defs>
<path d="M0,120 C700,70 1350,170 2667,104 L2667,240 L0,240Z" fill="#${pal.accent2}" fill-opacity="0.14"/>
<path d="M0,150 C640,96 1500,206 2667,138 L2667,240 L0,240Z" fill="url(#m)" fill-opacity="0.12"/>
<path d="M0,149 C640,95 1500,205 2667,137" fill="none" stroke="#${pal.accent}" stroke-opacity="0.35" stroke-width="3"/></svg>`;
      s.addImage({ path: await kit.svgPng(`footer-${pal.blue}-${pal.accent}-${pal.accent2}`, svg), x: 0, y: 6.3, w: W, h: 1.2 });
    }
    const ft = deck.footer || {}, q = { small: true, c: pal.navy, tr: 45, one: true, ov: true };
    kit.text(s, ft.left, L, 7.1, 4.2, 0.24, { sz: 9, ...q });
    kit.text(s, ft.right, R - 6.2, 7.1, 6.2, 0.24, { sz: 8.5, al: 'right', cs: 1, ...q });
  }
  /** takeaway: { text, lead, art } the one message to remember, in a bar above the footer */
  async function takeaway(s, c) {
    if (!c.takeaway) return;
    const o = typeof c.takeaway === 'string' ? { text: c.takeaway } : c.takeaway;
    kit.card(s, L, barY, CW, barH);
    await kit.gradient(s, L, barY, CW, barH, pal.tint, 'FFFFFF', 0.12, 'h', { o2: 0 });
    let tx = L + 0.22;
    const f = o.art && kit.findPic(o.art);
    if (f) {
      const m = await sharp(f).metadata(), r = m.width / m.height;
      let h = barH + 0.04, w = h * r;
      if (w > 1.05) { w = 1.05; h = w / r; }
      s.addImage({ path: f, x: L + 0.14, y: barY + barH - h - 0.03, w, h });
      tx = L + 0.14 + w + 0.16;
    }
    const runs = o.lead ? [{ t: o.lead + ' ', b: true, c: pal.accent }, ...kit.parse(o.text, pal.accent)] : o.text;
    kit.text(s, runs, tx, barY, R - tx - 0.2, barH, { type: 'bar', wt: 'sb', c: pal.navy, va: 'middle', max: 2 });
  }
  /** a new slide with the shared parts; q.title: false leaves out title and takeaway */
  async function frame(c, q = {}) {
    const s = kit.newSlide(c);
    background(s);
    await logos(s);
    await tagline(s);
    if (q.title !== false) title(s, c);
    await footer(s);
    if (q.title !== false) await takeaway(s, c);
    return s;
  }
  return { drawBackground: background, logos, logoSize, tagline, footer, frame };
};
