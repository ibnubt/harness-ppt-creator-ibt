const { L, CW, top, topSub, bottom, barY, gapX, gapY, pad, labelRow } = require('../tokens').GRID;
module.exports = {
  about: 'Slide isi: judul dua baris, lalu kolom-kolom berisi blok',
  fields: {
    title: '[baris 1, baris 2]', subtitle: 'opsional, satu kalimat',
    columns: '[{ w: lebar relatif, blocks: [{ type, title, icon, h: tinggi relatif, ... }] }]',
    takeaway: 'opsional: { text, lead, art }, paling banyak 2 slide per deck',
  },
  async draw(kit, c) {
    const s = await kit.frame(c), cols = c.columns || [];
    const y0 = c.subtitle ? topSub : top, y1 = c.takeaway ? barY - 0.16 : bottom;
    const wsum = cols.reduce((a, k) => a + (k.w || 1), 0), wAll = CW - gapX * (cols.length - 1);
    let x = L;
    for (const col of cols) {
      const blocks = col.blocks || [], w = wAll * (col.w || 1) / wsum;
      const hsum = blocks.reduce((a, b) => a + (b.h || 1), 0), hAll = y1 - y0 - gapY * (blocks.length - 1);
      let y = y0;
      for (const b of blocks) {
        const h = hAll * (b.h || 1) / hsum, block = kit.blockOf(b);
        if (block) {
          if (block.bare && block.bare(b)) await kit.within({ x, y, w, h }, () => block.draw(kit, s, b, x, y, w, h));   // draws its own card
          else {
            kit.card(s, x, y, w, h);
            const li = b.icon ? 0.32 : 0, pt = b.title ? labelRow : pad;
            if (b.title) {
              if (b.icon) await kit.icon(s, b.icon, x + pad, y + pad - 0.01, 0.25);
              kit.label(s, b.title, x + pad + li, y + pad, w - pad * 2 - li);
            }
            const box = { x: x + pad, y: y + pt, w: w - pad * 2, h: h - pt - pad };
            await kit.within(box, () => block.draw(kit, s, b, box.x, box.y, box.w, box.h));
          }
        }
        y += h + gapY;
      }
      x += w + gapX;
    }
  },
};
