module.exports = {
  about: 'Jadwal: baris pekerjaan terhadap bulan atau minggu',
  fields: { periods: '[nama bulan atau minggu]', rows: '[{ label, from, to, text }]; from dan to = nomor periode mulai dari 1, keduanya ikut dihitung; sama = satu periode', labelW: 'lebar kolom pekerjaan (inci, bawaan 2.6)' },
  async draw(kit, s, b, x, y, w, h) {
    const { pal, pres } = kit, ps = b.periods || [], rows = b.rows || [], lw = b.labelW || 2.6, hh = 0.4, cw = (w - lw) / ps.length, rh = (h - hh - 0.08) / rows.length;
    const gx = x + lw, y0 = y + hh + 0.08;
    ps.forEach((p, i) => {
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: gx + i * cw + 0.03, y, w: cw - 0.06, h: hh, rectRadius: 0.06, fill: { color: pal.navy }, line: { type: 'none' } });
      kit.text(s, p, gx + i * cw + 0.06, y, cw - 0.12, hh, { type: 'schedule', wt: 'b', c: pal.white, al: 'center', va: 'middle', one: true });
    });
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i], yy = y0 + i * rh, bh = Math.min(0.42, rh - 0.14), bx = gx + (r.from - 1) * cw + 0.05, bw = (r.to - r.from + 1) * cw - 0.1;
      if (r.from < 1 || r.to > ps.length || r.to < r.from) kit.warn('jadwal', `"${r.label}": periode ${r.from}-${r.to} di luar 1-${ps.length}`);
      if (i % 2 === 0) kit.panel(s, x, yy, w, rh, pal.tile);
      kit.text(s, r.label, x + 0.14, yy, lw - 0.24, rh, { type: 'schedule', wt: 'b', c: pal.navy, va: 'middle', max: 2 });
      await kit.gradient(s, bx, yy + (rh - bh) / 2, bw, bh, pal.blue, pal.accent, 0.08, 'h');
      if (r.text) kit.text(s, r.text, bx + 0.1, yy + (rh - bh) / 2, bw - 0.2, bh, { type: 'schedule', wt: 'sb', c: pal.white, al: 'center', va: 'middle', one: true });
    }
  },
};
