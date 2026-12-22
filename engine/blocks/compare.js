// Two sides with an arrow between them: before and after, today and with the system, manual and automatic.
module.exports = {
  about: 'Dua sisi dengan panah di tengah: sebelum dan sesudah, cara lama dan cara baru',
  fields: { left: '{ label, icon, items: [teks] } sisi kiri, mis. "Sekarang"', right: '{ label, icon, items: [teks] } sisi kanan yang ditonjolkan', arrow: 'opsional, kata pendek di atas panah' },
  need(kit, b, w) {
    const sw = (w - 0.9) / 2 - 0.7, rows = side => (side.items || []).reduce((a, t) => a + Math.max(0.42, kit.heightOf(t, sw, kit.type.nodeText[0]) + 0.16), 0);
    return 0.78 + Math.max(rows(b.left || {}), rows(b.right || {}));
  },
  async draw(kit, s, b, x, y, w, h) {
    const { pal } = kit, ga = 0.9, sw = (w - ga) / 2;
    await side(kit, s, b.left || {}, x, y, sw, h, false);
    await side(kit, s, b.right || {}, x + sw + ga, y, sw, h, true);
    const d = 0.56, cx = x + sw + ga / 2;
    await kit.gradient(s, cx - d / 2, y + h / 2 - d / 2, d, d, pal.navy, pal.blue, d / 2, 'd');
    await kit.icon(s, 'arrow-right', cx - 0.15, y + h / 2 - 0.15, 0.3, 'FFFFFF');
    if (b.arrow) kit.text(s, b.arrow, x + sw + 0.03, y + h / 2 - d / 2 - 0.56, ga - 0.06, 0.48, { type: 'nodeText', wt: 'b', c: pal.accent, al: 'center', va: 'bottom', max: 2 });
  },
};
async function side(kit, s, q, x, y, w, h, hl) {
  const { pal, pres } = kit, items = kit.clip(q.items, 6, 'poin');
  if (hl) s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: pal.tint }, line: { color: pal.accent, width: 1.25 } });
  else kit.panel(s, x, y, w, h, pal.tile, 0.1);
  const d = q.icon ? 0.4 : 0;
  if (d) await kit.disc(s, q.icon, x + 0.2, y + 0.18, d);
  kit.text(s, q.label, x + 0.2 + (d ? d + 0.12 : 0), y + 0.18, w - 0.4 - (d ? d + 0.12 : 0), 0.4, { type: 'nodeHead', wt: 'b', c: hl ? pal.accent : pal.navy, va: 'middle', one: true });
  kit.hline(s, x + 0.2, y + 0.7, w - 0.4, hl ? pal.accent2 : pal.line, 1);
  const top = y + 0.82, rh = Math.min(0.78, (y + h - 0.14 - top) / Math.max(1, items.length));
  for (let i = 0; i < items.length; i++) {
    const iy = top + i * rh, m = 0.22;
    await kit.icon(s, hl ? 'circle-check' : 'circle-minus', x + 0.22, iy + (rh - m) / 2, m, hl ? pal.accent : pal.muted);
    kit.text(s, items[i], x + 0.56, iy, w - 0.76, rh, { type: 'nodeText', c: hl ? pal.ink : pal.body, va: 'middle', max: 3 });
  }
}
