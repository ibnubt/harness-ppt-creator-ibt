module.exports = {
  about: 'Langkah bernomor yang dihubungkan garis, boleh dengan ilustrasi di atasnya',
  fields: { items: '[{ title, points: [teks], image }], 3-4 langkah', lastHl: 'true: langkah terakhir diberi warna aksen', imgH: 'tinggi ilustrasi (inci, bawaan 1.25)' },
  async draw(kit, s, b, x, y, w, h) {
    const { pal, pres } = kit, it = b.items || [], n = it.length, cw = w / n, d = 0.36, ih = it.some(e => e.image) ? (b.imgH || 1.25) : 0;
    for (let i = 0; i < n; i++) if (it[i].image) await kit.fitPic(s, it[i].image, x + i * cw, y, Math.min(1.4, cw - 0.3), ih, 'bottom');
    if (ih) { y += ih + 0.14; h -= ih + 0.14; }
    else { const need = d + 0.6 + Math.max(1, ...it.map(e => (e.points || []).length)) * 0.5; if (h > need + 0.2) { y += (h - need) / 2; h = need; } }   // centred when there is room
    kit.hline(s, x + d / 2, y + d / 2, w - cw + 0.01, pal.accent2, 1.5);
    it.forEach((e, i) => {
      const xx = x + i * cw, pts = e.points || [], py = y + d + 0.6, ph = Math.min(0.5, (h - d - 0.6) / Math.max(1, pts.length));
      s.addShape(pres.shapes.OVAL, { x: xx, y, w: d, h: d, fill: { color: i === n - 1 && b.lastHl ? pal.accent : pal.navy }, line: { color: pal.white, width: 2 } });
      kit.text(s, String(i + 1), xx, y, d, d, { sz: 12, wt: 'b', c: pal.white, al: 'center', va: 'middle', one: true, ov: true });
      kit.text(s, e.title, xx, y + d + 0.1, cw - 0.2, 0.46, { type: 'phaseTitle', wt: 'b', c: pal.navy, max: 2 });
      pts.forEach((p, j) => {
        s.addShape(pres.shapes.OVAL, { x: xx, y: py + j * ph + 0.08, w: 0.06, h: 0.06, fill: { color: pal.accent }, line: { type: 'none' } });
        kit.text(s, p, xx + 0.14, py + j * ph, cw - 0.36, ph, { type: 'phasePoint', c: pal.body, max: 3 });
      });
    });
  },
};
