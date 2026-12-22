// Drawing primitives: icons, cards, gradients, pictures. Generated pictures are kept in <deck>/.cache.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const sharp = require('sharp'), React = require('react');
const { renderToStaticMarkup } = require('react-dom/server'), LU = require('react-icons/lu');
const { GRID } = require('./tokens');
const { genName } = require('./images');

// duotone: closed shapes get a light fill under the navy outline. Shapes that bring their own fill
// (the small dots in key-round, tag, vault and others) keep it: a second fill attribute breaks the SVG.
const duo = (svg, color) => svg
  .replace(/<(rect|circle|ellipse|polygon)\b([^>]*)>/g, (m, tag, a) => (/\sfill=/.test(a) ? m : `<${tag} fill="#${color}" fill-opacity="0.55"${a}>`))
  .replace(/<path\b([^>]*)>/g, (m, a) => (/\sfill=/.test(a) || !/\sd="[^"]*[zZ]"/.test(a) ? m : `<path fill="#${color}" fill-opacity="0.55"${a}>`));

/** width / height of a PNG or JPEG file, read from its header (layout runs before any drawing) */
function aspectOf(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return b.readUInt32BE(16) / b.readUInt32BE(20);
  for (let i = 2; i < b.length - 9;) {
    const m = b[i + 1], len = b.readUInt16BE(i + 2);
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return b.readUInt16BE(i + 7) / b.readUInt16BE(i + 5);
    i += 2 + len;
  }
  return 4 / 3;
}

const luName = n => (/^Lu[A-Z]/.test(n) ? n : 'Lu' + String(n).split(/[-_\s]+/).map(p => p[0].toUpperCase() + p.slice(1)).join(''));

module.exports = kit => {
  const { pres, pal } = kit;
  const svgPng = async (name, svg) => {
    if (name.length > 60) name = name.slice(0, 20) + '-' + crypto.createHash('md5').update(svg).digest('hex').slice(0, 12);
    const f = path.join(kit.cache, name + '.png');
    if (!fs.existsSync(f)) await sharp(Buffer.from(svg)).png().toFile(f);
    return f;
  };

  /* icons: Lucide names (https://lucide.dev/icons) */
  const duotone = kit.design.icons === 'duotone';
  const iconSvg = (n, color, px) => {
    const k = LU[luName(n)];
    if (!k) kit.warn('ikon', `"${n}" bukan nama ikon Lucide; digambar sebagai lingkaran`);
    return renderToStaticMarkup(React.createElement(k || LU.LuCircle, { size: px, color: '#' + color, strokeWidth: 2 }));
  };
  async function icon(s, n, x, y, d, color = pal.accent) {
    if (!n) return;
    if (duotone && color !== 'FFFFFF') return s.addImage({ path: await svgPng(`icd-${luName(n)}-${pal.accent2}-${pal.navy}`, duo(iconSvg(n, pal.navy, 256), pal.accent2)), x, y, w: d, h: d });
    s.addImage({ path: await svgPng(`ic-${luName(n)}-${color}`, iconSvg(n, color, 256)), x, y, w: d, h: d });
  }
  /** an icon on a round light disc */
  async function disc(s, n, x, y, d) {
    if (!n) return;
    const ring = duotone ? ` stroke="#${pal.accent2}" stroke-opacity="0.45" stroke-width="5"` : '';
    const ic = duotone ? duo(iconSvg(n, pal.navy, 136), pal.accent2).replace('<svg', '<svg x="60" y="60"') : iconSvg(n, pal.accent, 120).replace('<svg', '<svg x="68" y="68"');
    const key = `disc-${duotone ? 'd' : 'l'}-${luName(n)}-${pal.tint}-${pal.accent}-${pal.accent2}-${pal.navy}`;
    s.addImage({ path: await svgPng(key, `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><circle cx="128" cy="128" r="124" fill="#${pal.tint}"${ring}/>${ic}</svg>`), x, y, w: d, h: d });
  }

  /* surfaces */
  /** gradient rounded rectangle. dir: 'h' left to right | 'd' diagonal. q.o1, q.o2: opacity of both ends */
  async function gradient(s, x, y, w, h, c1, c2, r = 0.1, dir = 'd', q = {}) {
    const px = 150, ww = Math.max(2, Math.round(w * px)), hh = Math.max(2, Math.round(h * px)), rr = Math.min(r * px, hh / 2, ww / 2);
    const v = dir === 'h' ? 'x2="1" y2="0"' : 'x2="1" y2="0.6"', o1 = q.o1 ?? 1, o2 = q.o2 ?? 1;
    s.addImage({ path: await svgPng(`gr-${c1}-${c2}-${ww}x${hh}-${r}-${dir}-${o1}-${o2}`, `<svg xmlns="http://www.w3.org/2000/svg" width="${ww}" height="${hh}"><defs><linearGradient id="g" x1="0" y1="0" ${v}><stop offset="0" stop-color="#${c1}" stop-opacity="${o1}"/><stop offset="1" stop-color="#${c2}" stop-opacity="${o2}"/></linearGradient></defs><rect width="${ww}" height="${hh}" rx="${rr}" fill="url(#g)"/></svg>`), x, y, w, h });
  }
  /** a soft white glow behind text that sits on the background picture */
  async function glow(s, x, y, w, h, op = 0.9) {
    s.addImage({ path: await svgPng(`glow-${op}`, `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><defs><radialGradient id="g" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff" stop-opacity="${op}"/><stop offset="0.6" stop-color="#fff" stop-opacity="${op * 0.75}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="600" height="400" fill="url(#g)"/></svg>`), x, y, w, h });
  }
  const shadow = () => ({ type: 'outer', color: '1B3A6B', opacity: 0.1, blur: 12, offset: 3, angle: 90 });
  const card = (s, x, y, w, h, r = 0.12) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: r, fill: { color: pal.white }, line: { color: 'E3EBF5', width: 0.75 }, shadow: shadow() });
  const panel = (s, x, y, w, h, fill = pal.tint, r = 0.08) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: r, fill: { color: fill }, line: { color: fill, width: 0 } });
  const hline = (s, x, y, w, color = pal.line, width = 0.75) => s.addShape(pres.shapes.LINE, { x, y, w, h: 0, line: { color, width } });
  const vline = (s, x, y, h, color = pal.line, width = 0.75) => s.addShape(pres.shapes.LINE, { x, y, w: 0, h, line: { color, width } });
  /** the short accent bar under a title */
  const accentBar = (s, x, y, w, h = 0.05) => s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: pal.accent }, line: { type: 'none' } });

  /* pictures */
  /** a picture: { gen } drawn for this deck (images/), or a file in the deck folder. The layout samples also see
   *  layouts/_gambar; a client deck does not, so a sample picture never ends up in a deck by accident. */
  const findPic = k => {
    if (!k) return null;
    if (typeof k === 'object') {
      const f = path.join(kit.dir, 'images', genName(k) + '.png');
      if (fs.existsSync(f)) return f;
      kit.ungen.set(genName(k), String(k.gen || ''));
      return null;
    }
    for (const base of [kit.dir, kit.samples].filter(Boolean)) {
      const f = path.resolve(base, k);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
    }
    if (!kit.samples && fs.existsSync(path.resolve(kit.samplePics, k))) kit.generic.add(k);
    else kit.missing.add(k);
    return null;
  };
  const picName = k => (k && typeof k === 'object' ? genName(k) : path.basename(String(k)));
  /** where a picture is still missing: a dashed box that says what goes there */
  function placeholder(s, k, x, y, w, h) {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: pal.tint }, line: { color: pal.accent2, width: 1, dashType: 'dash' } });
    const gen = k && typeof k === 'object', sample = !gen && kit.generic.has(k), sub = gen ? String(k.gen || '') : sample ? 'gambar contoh layout, tidak dipakai di deck klien' : String(k);
    const head = gen ? 'Gambar belum dibuat' : sample ? 'Ganti dengan { "gen": ... }' : 'Gambar tidak ditemukan', big = h > 0.9 && w > 1.6;
    kit.text(s, head, x + 0.1, y + h / 2 - (big ? 0.34 : 0.13), w - 0.2, 0.26, { sz: 11, wt: 'b', c: pal.accent, al: 'center', one: true, ov: true, small: true, quiet: true });
    if (big) kit.text(s, sub, x + 0.15, y + h / 2 - 0.06, w - 0.3, Math.min(0.9, h / 2), { sz: 9, c: pal.muted, al: 'center', max: 4, ov: true, small: true, quiet: true });
  }
  /** a whole picture inside a box, never cropped. align: 'center' | 'bottom' */
  async function fitPic(s, k, x, y, w, h, align = 'center') {
    if (w <= 0.05 || h <= 0.05) return kit.warn('muat', `tidak ada ruang untuk gambar ${picName(k)}: beri bloknya "h" lebih besar`);
    const f = findPic(k);
    if (!f) return placeholder(s, k, x, y, w, h);
    const m = await sharp(f).metadata(), r = m.width / m.height;
    let iw = w, ih = w / r;
    if (ih > h) { ih = h; iw = h * r; }
    s.addImage({ path: f, x: x + (w - iw) / 2, y: align === 'bottom' ? y + h - ih : y + (h - ih) / 2, w: iw, h: ih });
  }
  /** a photo cropped to fill a box, laid onto the background picture so faded edges blend in.
   *  q.r: corner radius (in) · q.fadeLeft: fraction of the width that fades in · q.ay: vertical crop anchor 0..1 · q.onCard: the box is on a white card */
  async function photo(s, k, x, y, w, h, q = {}) {
    const f = findPic(k);
    if (!f) return placeholder(s, k, x, y, w, h);
    const ay = q.ay ?? 0.5, fl = q.fadeLeft || 0, bgFile = kit.background;
    const key = crypto.createHash('md5').update([f, fs.statSync(f).mtimeMs, w, h, x, y, q.r || 0, fl, ay, q.onCard ? 'card' : bgFile].join('|')).digest('hex').slice(0, 16);
    const out = path.join(kit.cache, `ph-${key}.jpg`);
    if (!fs.existsSync(out)) {
      const m = await sharp(f).metadata(), ar = w / h;
      let cw = m.width, ch = Math.round(m.width / ar);
      if (ch > m.height) { ch = m.height; cw = Math.round(m.height * ar); }
      const PW = Math.min(cw, Math.round(w * 200), 2000), PH = Math.round(PW / ar), rr = Math.round((q.r || 0) / w * PW);
      const stops = fl ? Array.from({ length: 9 }, (_, i) => { const u = i / 8; return `<stop offset="${u * fl}" stop-color="#fff" stop-opacity="${u * u * (3 - 2 * u)}"/>`; }).join('') : '<stop offset="0" stop-color="#fff"/>';
      const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0">${stops}</linearGradient></defs><rect width="${PW}" height="${PH}" rx="${rr}" fill="url(#g)"/></svg>`);
      const pic = await sharp(f).extract({ left: Math.round((m.width - cw) / 2), top: Math.round((m.height - ch) * ay), width: cw, height: ch }).resize(PW, PH).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
      let base;
      if (q.onCard) base = await sharp({ create: { width: PW, height: PH, channels: 3, background: '#ffffff' } }).png().toBuffer();
      else {
        const b = await sharp(bgFile).metadata(), kx = b.width / GRID.W, left = Math.max(0, Math.round(x * kx)), top = Math.max(0, Math.round(y * kx));
        base = await sharp(bgFile).extract({ left, top, width: Math.min(b.width - left, Math.round(w * kx)), height: Math.min(b.height - top, Math.round(h * kx)) }).resize(PW, PH, { fit: 'fill' }).toBuffer();
      }
      await sharp(base).composite([{ input: pic }]).jpeg({ quality: 86 }).toFile(out);
    }
    s.addImage({ path: out, x, y, w, h });
  }

  /** width / height of a picture; a picture not drawn yet counts as the usual cut-out shape */
  const aspect = k => { const f = findPic(k); return f ? aspectOf(f) : 1.25; };
  return { aspect, svgPng, icon, disc, gradient, glow, card, panel, hline, vline, accentBar, findPic, fitPic, photo, placeholder };
};
module.exports.duo = duo;
module.exports.aspectOf = aspectOf;
module.exports.luName = luName;
