// One to four big numbers in a row: the number is the focal point, the label says what it counts.
module.exports = {
  about: 'Angka besar sebagai titik fokus: 1-4 angka berjajar, masing-masing dengan keterangan',
  fields: { items: '[{ value, label, sub, icon }], 1-4; value pendek dengan satuannya, mis. "5 tahun"', hl: 'nomor angka yang diberi warna aksen, mulai dari 1' },
  need(kit, b, w) {
    const it = (b.items || []).slice(0, 4), cw = w / Math.max(1, it.length) - 0.3;
    return Math.max(...it.map(e => (e.icon ? 0.62 : 0) + 0.8 + kit.heightOf(e.label || '', cw, kit.type.statLabel[0], 'sb') + (e.sub ? 0.08 + kit.heightOf(e.sub, cw, kit.type.statSub[0]) : 0)), 1) + 0.2;
  },
  async draw(kit, s, b, x, y, w, h) {
    const { pal } = kit, it = kit.clip(b.items, 4, 'angka'), n = it.length, cw = w / n, P = n > 1 ? 0.22 : 0.1;
    const vs = n === 1 && h > 1.6 ? 60 : kit.type.statValue[0], vh = vs * 1.25 / 72;
    for (let i = 0; i < n; i++) {
      const e = it[i], xx = x + i * cw, tx = xx + (i ? P : 0.04), tw = cw - P - (i ? P : 0.04), hl = b.hl === i + 1;
      const lh = kit.heightOf(e.label || '', tw, kit.type.statLabel[0], 'sb'), sh = e.sub ? kit.heightOf(e.sub, tw, kit.type.statSub[0]) : 0;
      const d = e.icon ? 0.5 : 0, block = (d ? d + 0.12 : 0) + vh + 0.04 + lh + (sh ? 0.08 + sh : 0), top = y + Math.max(0, (h - block) / 2);
      if (i) kit.vline(s, xx, y + 0.1, h - 0.2, pal.line, 1);
      if (d) await kit.disc(s, e.icon, tx, top, d);
      const vy = top + (d ? d + 0.12 : 0);
      kit.text(s, e.value, tx, vy, tw, vh, { type: 'statValue', sz: vs, wt: 'b', c: hl ? pal.accent : pal.navy, one: true, va: 'bottom' });
      kit.text(s, e.label, tx, vy + vh + 0.04, tw, lh + 0.04, { type: 'statLabel', wt: 'sb', c: pal.ink, max: 3 });
      if (e.sub) kit.text(s, e.sub, tx, vy + vh + 0.12 + lh, tw, sh + 0.04, { type: 'statSub', c: pal.body, max: 4 });
    }
  },
};
