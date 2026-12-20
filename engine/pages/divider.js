const { W, L, CW } = require('../tokens').GRID;
module.exports = {
  about: 'Pembatas bagian: ilustrasi di tengah, judul bagian, dan daftar isinya',
  fields: { kicker: 'mis. "Bagian 01"', title: 'nama bagian', subtitle: 'satu kalimat', items: '[isi bagian ini], satu baris', art: 'ilustrasi tanpa latar' },
  async draw(kit, c) {
    const { pal } = kit, s = await kit.frame(c, { title: false });
    if (c.art) await kit.fitPic(s, c.art, W / 2 - 1.7, 1.2, 3.4, 2.2, 'bottom');
    kit.text(s, String(c.kicker || '').toUpperCase(), L, 3.58, CW, 0.26, { type: 'dividerKicker', wt: 'b', c: pal.accent, cs: 2, al: 'center', one: true });
    kit.text(s, [].concat(c.title).join(' '), L, 3.86, CW, 0.75, { type: 'dividerTitle', wt: 'b', c: pal.navy, al: 'center', one: true });
    kit.accentBar(s, W / 2 - 0.4, 4.7, 0.8);
    kit.text(s, c.subtitle, L + 1.5, 4.9, CW - 3, 0.5, { type: 'dividerSubtitle', c: pal.muted, al: 'center', max: 2 });
    if (c.items) kit.text(s, c.items.join('\u2003·\u2003'), L, 5.55, CW, 0.36, { type: 'dividerItems', wt: 'sb', c: pal.navy, al: 'center', one: true });
  },
};
