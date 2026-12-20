module.exports = {
  about: 'Gambar: ilustrasi, screenshot, atau foto',
  fields: { image: 'file gambar', fit: '"contain" tampil utuh (bawaan) | "cover" memenuhi kotak', title: 'opsional, label di atas gambar' },
  bare: b => !b.title,
  async draw(kit, s, b, x, y, w, h) {
    if (b.fit === 'cover') return kit.photo(s, b.image, x, y, w, h, { r: b.title ? 0.08 : 0.12, onCard: !!b.title });
    if (b.title) return kit.fitPic(s, b.image, x, y, w, h);
    kit.card(s, x, y, w, h);
    await kit.fitPic(s, b.image, x + 0.12, y + 0.12, w - 0.24, h - 0.24);
  },
};
