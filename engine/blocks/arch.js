// A high-level architecture drawn with native shapes, so every box and arrow stays editable.
// Layers run left to right and are joined by arrows. One layer can be highlighted (the scope on offer).
// Bands underneath carry what spans several layers, such as storage or security.
const GAP = 0.08, BAND = 0.46;
module.exports = {
  about: 'Arsitektur tingkat tinggi: lapisan dari kiri ke kanan dengan panah, satu lapisan ditonjolkan, pita di bawah untuk yang melintasi lapisan',
  fields: {
    layers: '[{ label, sub, icon, items: [teks | { t, icon }], hl, cols, w }], 2-5 lapisan; hl: true untuk lingkup yang ditawarkan; cols: kolom kotak di lapisan itu; w: lebar relatif',
    links: '[teks | null] label panah antar lapisan, satu lebih sedikit dari jumlah lapisan; pendek, mis. "4G/5G"',
    bands: '[{ label, icon, items: [teks], from, to }] pita di bawah lapisan; from dan to = nomor lapisan mulai dari 1; paling banyak 2',
  },
  async draw(kit, s, b, x, y, w, h) {
    const { pal, pres } = kit, layers = kit.clip(b.layers, 5, 'lapisan'), bands = kit.clip(b.bands, 2, 'pita'), links = b.links || [];
    const n = layers.length, ga = links.some(Boolean) ? 0.82 : 0.4, lh = h - bands.length * (BAND + 0.1);
    const wt = layers.map(l => l.w || (l.hl ? 1.7 : 1)), sum = wt.reduce((a, c) => a + c, 0), free = w - ga * (n - 1);
    const xs = [], ws = wt.map(v => free * v / sum);
    ws.reduce((at, lw, i) => { xs[i] = at; return at + lw + ga; }, x);
    // one header height for all layers, so their boxes line up: room for the longest label and, if any layer has one, a sub line
    const [lsz] = kit.type.laneLabel, labW = (l, lw) => lw - 0.22 - (l.icon ? 0.4 : 0);
    const labH = Math.max(0.32, ...layers.map((l, i) => Math.min(0.56, kit.heightOf(l.label || '', labW(l, ws[i]), lsz) + 0.04)));
    const subY = 0.08 + labH + 0.02, hh = subY + (layers.some(l => l.sub) ? 0.3 : 0) + 0.04;

    for (let i = 0; i < n; i++) {
      const l = layers[i], xx = xs[i], lw = ws[i], items = l.items || [];
      if (l.hl) s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: xx, y, w: lw, h: lh, rectRadius: 0.1, fill: { color: pal.tint }, line: { color: pal.accent, width: 1.25 } });
      else kit.panel(s, xx, y, lw, lh, pal.tile, 0.1);
      const d = l.icon ? 0.32 : 0, tx = xx + 0.12 + (d ? d + 0.08 : 0), tw = labW(l, lw);
      if (d) await kit.disc(s, l.icon, xx + 0.12, y + 0.08 + (labH - d) / 2, d);
      kit.text(s, l.label, tx, y + 0.08, tw, labH, { type: 'laneLabel', wt: 'b', c: l.hl ? pal.accent : pal.navy, va: 'middle', max: 2 });
      if (l.sub) kit.text(s, l.sub, xx + 0.12, y + subY, lw - 0.24, 0.26, { type: 'laneCell', c: pal.muted, one: true });

      const cols = Math.max(1, l.cols || (items.length > 4 && lw > 3 ? 2 : 1)), rows = Math.ceil(items.length / cols) || 1;
      const top = y + hh + 0.04, room = lh - hh - 0.14, ih = Math.min(0.66, (room - GAP * (rows - 1)) / rows), cw = (lw - 0.24 - GAP * (cols - 1)) / cols;
      const y0 = top + Math.max(0, (room - rows * ih - GAP * (rows - 1)) / 2);
      for (let j = 0; j < items.length; j++) {
        const e = typeof items[j] === 'object' ? items[j] : { t: items[j] }, ix = xx + 0.12 + (j % cols) * (cw + GAP), iy = y0 + Math.floor(j / cols) * (ih + GAP);
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: ix, y: iy, w: cw, h: ih, rectRadius: 0.06, fill: { color: pal.white }, line: { color: l.hl ? pal.accent2 : 'DDE6F0', width: 0.75 } });
        const id = e.icon ? 0.26 : 0;
        if (id) await kit.icon(s, e.icon, ix + 0.1, iy + (ih - id) / 2, id, l.hl ? pal.accent : pal.navy);
        kit.text(s, e.t, ix + 0.1 + (id ? id + 0.08 : 0), iy + 0.03, cw - 0.2 - (id ? id + 0.08 : 0), ih - 0.06, { type: 'laneCell', c: pal.ink, va: 'middle', al: id ? 'left' : 'center', max: 3 });
      }
      if (i < n - 1) {
        const ax = xx + lw + 0.06, aw = ga - 0.12, cy = y + lh / 2;
        s.addShape(pres.shapes.LINE, { x: ax, y: cy, w: aw, h: 0, line: { color: pal.accent, width: 1.75, endArrowType: 'triangle' } });
        if (links[i]) kit.text(s, links[i], xx + lw, cy - 0.5, ga, 0.44, { type: 'laneCell', wt: 'b', c: pal.accent, al: 'center', va: 'bottom', max: 2 });
      }
    }

    for (let j = 0; j < bands.length; j++) {
      const k = bands[j], a = Math.max(1, Math.min(n, k.from || 1)) - 1, z = Math.max(a + 1, Math.min(n, k.to || n)) - 1;
      const bx = xs[a], bw = xs[z] + ws[z] - bx, by = y + lh + 0.1 + j * (BAND + 0.1), d = k.icon ? 0.24 : 0;
      kit.panel(s, bx, by, bw, BAND, pal.navy, 0.08);
      if (d) await kit.icon(s, k.icon, bx + 0.14, by + (BAND - d) / 2, d, 'FFFFFF');
      const runs = [{ t: k.label + ' ', b: true, c: pal.accent2 }, { t: '| ' + (k.items || []).join(' · ') }];
      kit.text(s, runs, bx + 0.14 + (d ? d + 0.1 : 0), by, bw - 0.28 - (d ? d + 0.1 : 0), BAND, { type: 'laneCell', c: pal.white, va: 'middle', one: true });
    }
  },
};
