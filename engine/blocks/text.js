module.exports = {
  about: 'Satu paragraf pendek, biasanya untuk catatan',
  fields: { text: 'kalimatnya; **tebal** untuk penekanan' },
  need: (kit, b, w) => kit.heightOf(b.text || '', w, kit.type.text[0]) + 0.12,
  async draw(kit, s, b, x, y, w, h) {
    const th = kit.heightOf(b.text, w, kit.type.text[0]);
    kit.text(s, b.text, x, y + Math.max(0, (h - th) / 2), w, th + 0.04, { type: 'text', c: kit.pal.ink });
  },
};
