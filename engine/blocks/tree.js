// A hierarchy: one node at the top, 2-5 under it, each with its own short list (group > entities > branches).
module.exports = {
  about: 'Hierarki: satu kotak di atas, 2-5 cabang di bawahnya, tiap cabang dengan daftar pendek',
  fields: { root: '{ label, sub, icon } kotak paling atas', children: '[{ label, sub, icon, items: [teks] }], 2-5; items paling banyak 5 per cabang' },
  async draw(kit, s, b, x, y, w, h) {
    const { pal, pres } = kit, r = b.root || {}, ch = kit.clip(b.children, 5, 'cabang'), n = ch.length, G = 0.16;
    const rw = Math.min(4.2, Math.max(2.6, w * 0.36)), rh = r.sub ? 0.86 : 0.6, rx = x + (w - rw) / 2;
    await kit.gradient(s, rx, y, rw, rh, pal.navy, pal.blue, 0.1, 'd');
    const ic = r.icon ? 0.3 : 0, tx = rx + 0.2 + (ic ? ic + 0.12 : 0), tw = rw - (tx - rx) - 0.2;
    if (ic) await kit.icon(s, r.icon, rx + 0.2, y + (rh - ic) / 2, ic, 'FFFFFF');
    kit.text(s, r.label, tx, y + (r.sub ? 0.1 : 0), tw, r.sub ? 0.38 : rh, { type: 'nodeHead', wt: 'b', c: pal.white, va: 'middle', one: true });
    if (r.sub) kit.text(s, r.sub, tx, y + 0.48, tw, 0.3, { type: 'nodeText', c: 'DCE6F5', one: true });

    const cw = (w - G * (n - 1)) / n, top = y + rh + 0.46, busY = y + rh + 0.23, mid = i => x + i * (cw + G) + cw / 2;
    const line = (x1, y1, x2, y2) => s.addShape(pres.shapes.LINE, { x: x1, y: y1, w: x2 - x1, h: y2 - y1, line: { color: pal.accent2, width: 1.5 } });
    line(x + w / 2, y + rh, x + w / 2, busY);
    if (n > 1) line(mid(0), busY, mid(n - 1), busY);
    for (let i = 0; i < n; i++) {
      const e = ch[i], cx = x + i * (cw + G), items = (e.items || []).slice(0, 5), d = e.icon ? 0.4 : 0, hh = e.sub ? 0.86 : 0.62;
      line(mid(i), busY, mid(i), top);
      kit.panel(s, cx, top, cw, y + h - top, pal.tile, 0.1);
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx, y: top, w: cw, h: hh, rectRadius: 0.1, fill: { color: pal.white }, line: { color: pal.accent2, width: 1 } });
      if (d) await kit.disc(s, e.icon, cx + 0.14, top + (hh - d) / 2, d);
      const lx = cx + 0.14 + (d ? d + 0.1 : 0), lw = cw - (lx - cx) - 0.12;
      kit.text(s, e.label, lx, top + (e.sub ? 0.1 : 0), lw, e.sub ? 0.36 : hh, { type: 'nodeTitle', wt: 'b', c: pal.navy, va: 'middle', one: true });
      if (e.sub) kit.text(s, e.sub, lx, top + 0.46, lw, 0.3, { type: 'nodeText', c: pal.muted, one: true });
      const room = y + h - top - hh - 0.12, ih = Math.min(0.5, (room - 0.08 * (items.length - 1)) / Math.max(1, items.length));
      items.forEach((t, j) => {
        const iy = top + hh + 0.1 + j * (ih + 0.08);
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx + 0.1, y: iy, w: cw - 0.2, h: ih, rectRadius: 0.06, fill: { color: pal.white }, line: { color: 'DDE6F0', width: 0.75 } });
        kit.text(s, t, cx + 0.2, iy, cw - 0.4, ih, { type: 'nodeText', c: pal.ink, va: 'middle', max: 2 });
      });
    }
  },
};
