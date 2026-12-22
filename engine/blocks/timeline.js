// Moments on a line: when, what, and one sentence. One moment can be highlighted.
module.exports = {
  about: 'Garis waktu: 3-6 titik waktu berurutan (tanggal, bulan, tahun, atau masa), satu bisa ditonjolkan',
  fields: { items: '[{ when, title, text, hl }], 3-6; when pendek, mis. "Tahun 1" atau "Q2 2027"; hl: true untuk titik yang ditonjolkan' },
  need(kit, b, w) {
    const it = b.items || [], cw = w / Math.max(1, it.length) - 0.24;
    return 1.25 + Math.max(0.3, ...it.map(e => kit.heightOf(e.title || '', cw, kit.type.timeTitle[0], 'b') + (e.text ? 0.06 + kit.heightOf(e.text, cw, kit.type.timeText[0]) : 0))) + 0.3;
  },
  async draw(kit, s, b, x, y, w, h) {
    const { pal, pres } = kit, it = kit.clip(b.items, 6, 'titik waktu'), n = it.length, cw = w / n;
    const body = e => kit.heightOf(e.title || '', cw - 0.48, kit.type.timeTitle[0], 'b') + (e.text ? 0.08 + kit.heightOf(e.text, cw - 0.48, kit.type.timeText[0]) : 0);
    const ph = Math.min(h - 0.98, Math.max(0.9, ...it.map(body)) + 0.4), top = y + Math.max(0, (h - 0.98 - ph) / 2), lineY = top + 0.62;
    s.addShape(pres.shapes.LINE, { x: x + cw / 2, y: lineY, w: cw * (n - 1), h: 0, line: { color: pal.accent2, width: 2 } });
    for (let i = 0; i < n; i++) {
      const e = it[i], cx = x + i * cw + cw / 2, d = e.hl ? 0.34 : 0.24, tx = x + i * cw + 0.12, tw = cw - 0.24;
      kit.text(s, e.when, tx, top, tw, 0.32, { type: 'timeWhen', wt: 'b', c: e.hl ? pal.accent : pal.navy, al: 'center', one: true });
      s.addShape(pres.shapes.OVAL, { x: cx - d / 2, y: lineY - d / 2, w: d, h: d, fill: { color: e.hl ? pal.accent : pal.navy }, line: { color: pal.white, width: 2.5 } });
      const py = lineY + 0.36;
      if (e.hl) s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: tx - 0.04, y: py, w: tw + 0.08, h: ph, rectRadius: 0.1, fill: { color: pal.tint }, line: { color: pal.accent, width: 1.25 } });
      else kit.panel(s, tx - 0.04, py, tw + 0.08, ph, pal.tile, 0.1);
      s.addShape(pres.shapes.LINE, { x: cx, y: lineY + d / 2, w: 0, h: py - lineY - d / 2, line: { color: pal.accent2, width: 1 } });
      const t1 = kit.heightOf(e.title || '', tw - 0.24, kit.type.timeTitle[0], 'b');
      kit.text(s, e.title, tx + 0.12, py + 0.14, tw - 0.24, t1 + 0.04, { type: 'timeTitle', wt: 'b', c: e.hl ? pal.accent : pal.navy, al: 'center', max: 2 });
      kit.text(s, e.text, tx + 0.12, py + 0.22 + t1, tw - 0.24, ph - t1 - 0.34, { type: 'timeText', c: pal.body, al: 'center', max: 6 });
    }
  },
};
