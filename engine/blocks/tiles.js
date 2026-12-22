// The tile height decides the form: one line (low), icon + title + text centred vertically (medium and tall),
// or icon on top with the text centred under it (a tall, narrow tile).
const { tileCols } = require('../layout');
const Q = 0.12, GAP = 0.1;
const avgLen = it => it.reduce((a, e) => a + String(e.title || '').length + String(e.text || '').length, 0) / Math.max(1, it.length);
module.exports = {
  about: 'Daftar poin dalam kotak: ikon, judul, satu kalimat. Isi selalu di tengah kotak',
  fields: { cols: 'jumlah kolom; tanpa ini dihitung dari jumlah poin dan lebar kotak', size: '"large" untuk 2-3 poin besar, boleh dengan gambar', items: '[{ icon, title, text, image }] (image hanya untuk "large")' },
  prefer: (kit, b) => (b.cols ? b.cols * Math.min(4.6, 3.2 + avgLen(b.items || []) / 70) : null),
  need(kit, b, w) {
    const it = b.items || [], cols = b.cols || tileCols(it.length, w), rows = Math.ceil(it.length / cols) || 1, tw = (w - GAP * (cols - 1)) / cols;
    const big = b.size === 'large', [xs] = kit.type[big ? 'tileTextLarge' : 'tileText'], inner = tw - (big ? 0.64 : 0.78) - (big && it.some(e => e.image) ? Math.min(tw * 0.26, 1.1) + 0.12 : 0);
    const th = Math.max(...it.map(e => Math.max(big ? 0.95 : 0.7, (big ? 0.62 : 0.55) + (e.text ? kit.heightOf(e.text, inner, xs) : 0))), 0.62);
    return rows * th * 1.15 + GAP * (rows - 1);
  },
  async draw(kit, s, b, x, y, w, h) {
    const { pal } = kit, it = b.items || [], cols = b.cols || tileCols(it.length, w, h), rows = Math.ceil(it.length / cols);
    const tw = (w - GAP * (cols - 1)) / cols, th = (h - GAP * (rows - 1)) / rows;
    for (let i = 0; i < it.length; i++) {
      const e = it[i], xx = x + (i % cols) * (tw + GAP), yy = y + Math.floor(i / cols) * (th + GAP);
      kit.panel(s, xx, yy, tw, th, pal.tile);
      if (th < 0.62) await oneLine(kit, s, e, xx, yy, tw, th);
      else if (b.size === 'large') await large(kit, s, e, xx, yy, tw, th);
      else if (th >= 1.9 && tw <= 4.4 && cols > 1) await stacked(kit, s, e, xx, yy, tw, th);
      else await medium(kit, s, e, xx, yy, tw, th);
    }
  },
};
async function oneLine(kit, s, e, x, y, w, h) {
  const { pal } = kit, d = 0.36;
  await kit.disc(s, e.icon, x + Q, y + (h - d) / 2, d);
  const runs = [{ t: e.title, b: true, c: pal.navy }, ...(e.text ? [{ t: ' ' + e.text }] : [])];
  kit.text(s, runs, x + Q + d + 0.1, y + 0.04, w - Q * 2 - d - 0.1, h - 0.08, { type: 'tileShort', c: pal.body, va: 'middle', max: Math.max(1, Math.floor((h - 0.08) / (kit.type.tileShort[0] * 1.25 / 72))) });
}
async function stacked(kit, s, e, x, y, w, h) {
  const { pal } = kit, d = 0.62, [ts] = kit.type.tileTitleLarge, [xs] = kit.type.tileTextLarge, tw = w - 0.44;
  const t1 = kit.heightOf(e.title, tw, ts, 'b'), t2 = e.text ? Math.min(kit.heightOf(e.text, tw, xs), h - d - t1 - 0.6) : 0;
  const top = y + Math.max(0.2, (h - (d + 0.18 + t1 + (t2 ? 0.1 + t2 : 0))) / 2);
  await kit.disc(s, e.icon, x + (w - d) / 2, top, d);
  kit.text(s, e.title, x + 0.22, top + d + 0.18, tw, t1 + 0.04, { type: 'tileTitleLarge', wt: 'b', c: pal.navy, al: 'center', max: 2 });
  kit.text(s, e.text, x + 0.22, top + d + 0.28 + t1, tw, t2 + 0.06, { type: 'tileTextLarge', c: pal.body, al: 'center', max: Math.max(1, Math.floor((h - d - t1 - 0.6) / 0.21)) });
}
async function medium(kit, s, e, x, y, w, h) {
  const { pal } = kit, tall = h >= 0.78 ? 'Tall' : '', [ts] = kit.type['tileTitle' + tall], [xs] = kit.type['tileText' + tall];
  const d = 0.42, tx = x + Q + d + 0.12, tw = w - (tx - x) - Q;
  const t1 = ts * 1.32 / 72, t2 = e.text ? kit.heightOf(e.text, tw, xs) : 0;
  const block = Math.max(d, t1 + (t2 ? 0.05 + t2 : 0)), ty = y + Math.max(0.08, (h - block) / 2);
  await kit.disc(s, e.icon, x + Q, t2 ? ty : y + (h - d) / 2, d);
  kit.text(s, e.title, tx, ty, tw, t1, { type: 'tileTitle' + tall, wt: 'b', c: pal.navy, one: true, va: 'middle' });
  kit.text(s, e.text, tx, ty + t1 + 0.05, tw, Math.min(t2 + 0.04, y + h - 0.06 - (ty + t1 + 0.05)), { type: 'tileText' + tall, c: pal.body, max: Math.max(1, Math.floor((h - t1 - 0.12) / (xs * 1.32 / 72))) });
}
async function large(kit, s, e, x, y, w, h) {
  const { pal } = kit, iw = e.image ? Math.min(w * 0.26, 1.1) : 0, ih = Math.min(h - 0.3, 0.95);
  const tx = x + Q + 0.52, tw = w - (tx - x) - Q - (iw ? iw + 0.12 : 0);
  const block = Math.max(0.4, 0.38 + (e.text ? Math.min(kit.heightOf(e.text, tw, kit.type.tileTextLarge[0]), h - 0.6) : 0)), off = Math.max(0, (h - block) / 2 - 0.13);
  await kit.disc(s, e.icon, x + Q, y + 0.13 + off, 0.4);
  if (e.image) await kit.fitPic(s, e.image, x + w - Q - iw, y + (h - ih) / 2, iw, ih);
  kit.text(s, e.title, tx, y + 0.14 + off, e.image ? tw : w - (tx - x) - Q, 0.34, { type: 'tileTitleLarge', wt: 'b', c: pal.navy, one: true, va: 'middle' });
  kit.text(s, e.text, tx, y + 0.52 + off, tw, h - 0.6 - off, { type: 'tileTextLarge', c: pal.body, max: Math.max(1, Math.floor((h - 0.6) / 0.21)) });
}
