const { W, H, L } = require('../tokens').GRID;
module.exports = {
  about: 'Sampul: judul besar di kiri, ilustrasi atau foto di kanan',
  fields: {
    kicker: 'baris kecil di atas judul', title: '[baris 1, baris 2]', subtitle: 'satu kalimat', meta: 'kota dan tanggal',
    art: 'ilustrasi tanpa latar, tampil utuh', photo: 'foto, memenuhi sisi kanan dan memudar ke kiri',
  },
  async draw(kit, c) {
    const { pal } = kit, s = kit.newSlide(c), t = [].concat(c.title || []);
    kit.drawBackground(s);
    if (c.photo) await kit.photo(s, c.photo, 4.4, 0, W - 4.4, H, { fadeLeft: 0.42 });
    s.addImage({ path: await kit.svgPng('cover-veil', '<svg xmlns="http://www.w3.org/2000/svg" width="1333" height="750"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0.7"/><stop offset="0.4" stop-color="#fff" stop-opacity="0.35"/><stop offset="0.52" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="1333" height="750" fill="url(#g)"/></svg>'), x: 0, y: 0, w: W, h: H });
    if (c.art) await kit.fitPic(s, c.art, 6.7, 0.55, 5.9, 6.5);
    await kit.glow(s, W - 3.2, -0.6, 3.6, 1.9, 0.9);
    await kit.logos(s);
    await kit.tagline(s);
    kit.text(s, c.kicker && String(c.kicker).toUpperCase(), L, 1.3, 6.4, 0.3, { type: 'coverKicker', wt: 'sb', c: pal.navy, cs: 1.5, one: true });
    kit.text(s, t[0], L, 1.68, 6.4, 0.82, { type: 'coverTitle', wt: 'b', c: pal.navy, one: true });
    kit.text(s, t[1], L, 2.46, 6.4, 0.82, { type: 'coverTitle', wt: 'b', c: pal.accent, one: true });
    const h = kit.text(s, c.subtitle, L, 3.42, 5.4, 0.9, { type: 'coverSubtitle', c: pal.ink, max: 2 });
    kit.accentBar(s, L, 3.42 + Math.max(0.3, h) + 0.18, 0.6);
    kit.text(s, c.meta, L, 6.75, 6, 0.3, { type: 'coverMeta', wt: 'sb', c: pal.navy, one: true });
  },
};
