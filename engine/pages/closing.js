const { W } = require('../tokens').GRID;
module.exports = {
  about: 'Penutup: ucapan terima kasih, logo, dan kontak',
  fields: { title: 'mis. "Terima Kasih"', subtitle: 'opsional', contacts: '[[ikon, teks]], paling banyak 3' },
  async draw(kit, c) {
    const { pal, brand } = kit, s = kit.newSlide(c);
    kit.drawBackground(s);
    await kit.glow(s, 1.8, 0.9, W - 3.6, 5.2, 0.85);
    kit.text(s, [].concat(c.title || 'Terima Kasih').join(' '), 1, 1.55, W - 2, 1.1, { type: 'closingTitle', wt: 'b', c: pal.navy, al: 'center', one: true });
    kit.text(s, c.subtitle, 1.5, 2.72, W - 3, 0.5, { type: 'closingSubtitle', wt: 'sb', c: pal.accent, al: 'center', max: 2 });
    kit.accentBar(s, W / 2 - 0.35, 3.38, 0.7);
    const row = [];
    if (brand.left) row.push({ path: brand.left, ...(await kit.logoSize(brand.left, 0.62 * 0.85)) });
    if (brand.right) row.push({ path: brand.right, ...(await kit.logoSize(brand.right, 0.62)) });
    const gap = 0.6;
    let x = (W - row.reduce((a, i) => a + i.w, 0) - gap * (row.length - 1)) / 2;
    row.forEach((it, i) => {
      if (i) kit.vline(s, x - gap / 2, 3.95, 0.6, 'B8C6DA');
      s.addImage({ path: it.path, x, y: 4.25 - it.h / 2, w: it.w, h: it.h });
      x += it.w + gap;
    });
    // the contacts are centred as one row, by their real text width
    const cs = kit.clip(c.contacts, 3, 'kontak'), tw = cs.map(t => kit.widthOf(t[1], kit.type.contact[0]) * 1.06 + 0.1), between = 0.75;
    x = (W - tw.reduce((a, t) => a + t + 0.5, 0) - between * (cs.length - 1)) / 2;
    for (let i = 0; i < cs.length; i++) {
      await kit.disc(s, cs[i][0], x, 5.2, 0.4);
      kit.text(s, cs[i][1], x + 0.5, 5.2, tw[i], 0.4, { type: 'contact', c: pal.ink, va: 'middle', one: true });
      x += tw[i] + 0.5 + between;
    }
    await kit.footer(s);
  },
};
