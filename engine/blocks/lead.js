module.exports = {
  about: 'Panel gelap untuk satu pesan utama, titik fokus slide (paling banyak satu per slide)',
  fields: { label: 'huruf kapital kecil di atas', icon: 'ikon di samping label', text: 'pesan utama', sub: 'penjelasan; \\n untuk baris baru', sz: 'ukuran teks utama (bawaan 22)' },
  bare: () => true,
  prefer: (kit, b) => Math.max(3.4, Math.min(4.4, 3.1 + String(b.text || '').length / 80)),
  need: (kit, b, w) => 0.88 + kit.heightOf(b.text || '', w - 0.6, b.sz || kit.type.leadText[0], 'b') + (b.sub ? 0.44 + kit.heightOf(b.sub, w - 0.6, kit.type.leadSub[0]) : 0),
  async draw(kit, s, b, x, y, w, h) {
    const { pal } = kit, P = 0.3, tw = w - P * 2, sz = b.sz || kit.type.leadText[0], li = b.icon ? 0.32 : 0;
    await kit.gradient(s, x, y, w, h, pal.navy, pal.blue, 0.14, 'd');
    const th = Math.min(Math.min(h * 0.5, 1.5), kit.heightOf(b.text, tw, sz, 'b'));
    const sh = b.sub ? Math.min(kit.heightOf(b.sub, tw, kit.type.leadSub[0]), h - 1.2 - th) : 0;
    const top = y + Math.max(P, (h - (0.28 + th + (b.sub ? 0.34 + sh : 0))) / 2);   // the whole group sits in the middle
    if (b.icon) await kit.icon(s, b.icon, x + P, top - 0.04, 0.24, 'FFFFFF');
    if (b.label) kit.label(s, b.label, x + P + li, top, tw - li, 'BFD3F2');
    kit.text(s, b.text, x + P, top + 0.28, tw, th + 0.04, { type: 'leadText', sz, wt: 'b', c: pal.white, max: 4 });
    if (b.sub) {
      kit.hline(s, x + P, top + 0.28 + th + 0.14, 0.6, '9DB7E0', 2);
      kit.text(s, b.sub, x + P, top + 0.28 + th + 0.3, tw, sh + 0.06, { type: 'leadSub', c: 'DCE6F5', max: 8 });
    }
  },
};
