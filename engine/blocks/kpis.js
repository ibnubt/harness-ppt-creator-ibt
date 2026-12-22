module.exports = {
  about: 'Angka kunci bertumpuk: ikon, angka besar, keterangan',
  fields: { items: '[{ icon, value, label }], 2-4 baris' },
  prefer: (kit, b) => Math.min(4.2, 3.1 + Math.max(0, ...(b.items || []).map(k => String(k.value || '').length)) * 0.06),
  need: (kit, b) => Math.min(4, (b.items || []).length) * 0.92,
  async draw(kit, s, b, x, y, w, h) {
    const { pal } = kit, ks = kit.clip(b.items, 4, 'angka'), rh = h / ks.length;
    for (let i = 0; i < ks.length; i++) {
      const k = ks[i], yy = y + i * rh, d = Math.min(0.72, rh * 0.62), tx = x + d + 0.3, tw = w - d - 0.4;
      if (i) kit.hline(s, x + 0.1, yy, w - 0.2);
      await kit.disc(s, k.icon, x + 0.1, yy + (rh - d) / 2, d);
      kit.text(s, k.value, tx, yy + rh / 2 - 0.46, tw, 0.5, { type: 'kpiValue', wt: 'b', c: pal.navy, va: 'bottom', one: true });
      kit.text(s, k.label, tx, yy + rh / 2 + 0.06, tw, Math.min(0.62, rh / 2 - 0.08), { type: 'kpiLabel', c: pal.body, max: 3 });
    }
  },
};
