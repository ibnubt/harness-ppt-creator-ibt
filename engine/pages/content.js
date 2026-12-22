const { L, top, topSub, bottom, barY, gapX, gapY, pad, labelRow } = require('../tokens').GRID;
const { arrange, widths, heights } = require('../layout');
module.exports = {
  about: 'Slide isi: judul dua baris, lalu blok-blok yang disusun menurut isinya',
  fields: {
    title: '[baris 1, baris 2]; judul sudah menyebut pesannya', subtitle: 'opsional, satu kalimat',
    message: 'satu kalimat: apa yang harus ditangkap audiens dari slide ini. Tidak tampil di slide; dipakai pemeriksaan audiens',
    blocks: '[{ type, ... }] blok slide ini; harness yang menyusun kolom, lebar, dan tingginya dari isinya',
    columns: '[{ w, blocks: [{ type, title, icon, h, ... }] }] kalau ingin mengatur kolom sendiri; tanpa w dan h ukurannya dihitung dari isi',
    takeaway: 'opsional: { text, lead, art }, paling banyak 2 slide per deck',
  },
  async draw(kit, c) {
    const s = await kit.frame(c), cols = c.columns || arrange(c.blocks || []);
    if (c.columns && c.blocks) kit.warn('isian', 'pakai "blocks" atau "columns", jangan keduanya; "blocks" diabaikan');
    const y0 = c.subtitle ? topSub : top, y1 = c.takeaway ? barY - 0.16 : bottom, H = y1 - y0, ws = widths(kit, cols, H);
    let x = L;
    for (const [ci, col] of cols.entries()) {
      const blocks = col.blocks || [], w = ws[ci], hs = heights(kit, blocks, w, H);
      let y = y0;
      for (const [bi, b] of blocks.entries()) {
        const h = hs[bi], block = kit.blockOf(b);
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
