module.exports = {
  about: 'Swimlane: tahap dari kiri ke kanan, satu baris per pihak',
  fields: { stages: '[nama tahap], 3-5', lanes: '[{ label, icon, system, cells: [teks | { t, span } | null] }]; system: true untuk baris sistem, span untuk kotak yang melewati beberapa tahap', labelW: 'lebar kolom pihak (inci, bawaan 1.75)' },
  async draw(kit, s, b, x, y, w, h) {
    const { pal, pres } = kit, st = b.stages || [], lanes = b.lanes || [], lw = b.labelW || 1.75, g = 0.08, hh = 0.56;
    const cx = x + lw + 0.08, cw = (w - lw - 0.08 - g * (st.length - 1)) / st.length, rh = (h - hh - 0.1 - g * (lanes.length - 1)) / lanes.length;
    st.forEach((t, j) => {
      const xx = cx + j * (cw + g);
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: xx, y, w: cw, h: hh, rectRadius: 0.06, fill: { color: pal.navy }, line: { type: 'none' } });
      kit.text(s, [{ t: `${j + 1}. `, c: pal.accent2 }, { t }], xx + 0.1, y, cw - 0.2, hh, { type: 'laneStage', wt: 'b', c: pal.white, va: 'middle', al: 'center', max: 2 });
    });
    for (let i = 0; i < lanes.length; i++) {
      const r = lanes[i], yy = y + hh + 0.1 + i * (rh + g);
      kit.panel(s, x, yy, w, rh, r.system ? pal.tint : pal.tile);
      if (r.icon) await kit.disc(s, r.icon, x + 0.12, yy + (rh - 0.34) / 2, 0.34);
      kit.text(s, r.label, x + (r.icon ? 0.54 : 0.14), yy, lw - (r.icon ? 0.56 : 0.16), rh, { type: 'laneLabel', wt: 'b', c: pal.navy, va: 'middle', max: 3 });
      let j = 0;
      for (const cell of r.cells || []) {
        const c = cell && typeof cell === 'object' ? cell : { t: cell }, sp = c.span || 1;
        if (c.t) {
          const xx = cx + j * (cw + g), ww = cw * sp + g * (sp - 1);
          s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: xx + 0.05, y: yy + 0.09, w: ww - 0.1, h: rh - 0.18, rectRadius: 0.06, fill: { color: r.system ? pal.accent : pal.white }, line: { color: r.system ? pal.accent : 'DDE6F0', width: 0.75 } });
          kit.text(s, c.t, xx + 0.12, yy + 0.09, ww - 0.24, rh - 0.18, { type: 'laneCell', c: r.system ? pal.white : pal.ink, wt: r.system ? 'b' : 'r', va: 'middle', al: 'center', max: 4 });
        }
        j += sp;
      }
    }
  },
};
