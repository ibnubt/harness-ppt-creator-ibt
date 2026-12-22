// One platform in the middle, the parts around it: modules, users, connected systems.
const G = 0.1;
module.exports = {
  about: 'Pusat dan modul: satu platform di tengah, 3-8 modul atau pihak di kiri dan kanannya, dihubungkan garis',
  fields: { center: '{ label, sub, icon } yang di tengah, mis. nama platform', items: '[{ icon, title, text }], 3-8; text satu kalimat pendek' },
  async draw(kit, s, b, x, y, w, h) {
    const { pal, pres } = kit, it = kit.clip(b.items, 8, 'modul'), c = b.center || {}, n = it.length;
    const d = Math.min(h * 0.66, 2.4, w * 0.27), ga = Math.max(0.45, w * 0.05), cw = (w - d - ga * 2) / 2, cx = x + w / 2, cy = y + h / 2;
    const sides = [it.slice(0, Math.ceil(n / 2)), it.slice(Math.ceil(n / 2))], boxes = [];
    sides.forEach((list, side) => {
      const k = list.length, ch = Math.min(1.15, (h - G * (k - 1)) / k), y0 = y + (h - (ch * k + G * (k - 1))) / 2;
      list.forEach((e, j) => boxes.push({ e, x: side ? x + w - cw : x, y: y0 + j * (ch + G), w: cw, h: ch, side }));
    });
    for (const q of boxes) {   // lines first, so the centre and the cards sit on top of them
      const ex = q.side ? q.x : q.x + q.w, ey = q.y + q.h / 2;
      s.addShape(pres.shapes.LINE, { x: Math.min(ex, cx), y: Math.min(ey, cy), w: Math.abs(cx - ex), h: Math.abs(cy - ey), flipH: (ex > cx) !== (ey > cy), line: { color: pal.accent2, width: 1.25 } });
      s.addShape(pres.shapes.OVAL, { x: ex - 0.05, y: ey - 0.05, w: 0.1, h: 0.1, fill: { color: pal.accent }, line: { type: 'none' } });
    }
    s.addShape(pres.shapes.OVAL, { x: cx - d / 2 - 0.14, y: cy - d / 2 - 0.14, w: d + 0.28, h: d + 0.28, fill: { color: pal.tint }, line: { color: pal.accent2, width: 1 } });
    await kit.gradient(s, cx - d / 2, cy - d / 2, d, d, pal.navy, pal.blue, d / 2, 'd');
    const tw = d * 0.74, tx = cx - tw / 2, [hs] = kit.type.nodeHead, lh = kit.heightOf(c.label || '', tw, hs, 'b'), sh = c.sub ? kit.heightOf(c.sub, tw, kit.type.nodeText[0]) : 0;
    const ic = c.icon ? 0.34 : 0, top = cy - (ic + (ic ? 0.08 : 0) + lh + (sh ? 0.06 + sh : 0)) / 2;
    if (ic) await kit.icon(s, c.icon, cx - ic / 2, top, ic, 'FFFFFF');
    kit.text(s, c.label, tx, top + (ic ? ic + 0.08 : 0), tw, lh + 0.04, { type: 'nodeHead', wt: 'b', c: pal.white, al: 'center', max: 3 });
    if (c.sub) kit.text(s, c.sub, tx, top + (ic ? ic + 0.08 : 0) + lh + 0.06, tw, sh + 0.04, { type: 'nodeText', c: 'DCE6F5', al: 'center', max: 3 });
    for (const q of boxes) await node(kit, s, q.e, q.x, q.y, q.w, q.h);
  },
};
/** a card with an icon disc, a title and one line of text, centred vertically */
async function node(kit, s, e, x, y, w, h) {
  const { pal } = kit, d = Math.min(0.42, h - 0.2), tx = x + 0.14 + d + 0.12, tw = w - (tx - x) - 0.14, [ts] = kit.type.nodeTitle, [xs] = kit.type.nodeText;
  kit.card(s, x, y, w, h, 0.1);
  const t1 = ts * 1.3 / 72, t2 = e.text ? Math.min(kit.heightOf(e.text, tw, xs), h - t1 - 0.2) : 0, block = t1 + (t2 ? 0.04 + t2 : 0), ty = y + (h - block) / 2;
  await kit.disc(s, e.icon, x + 0.14, y + (h - d) / 2, d);
  kit.text(s, e.title, tx, ty, tw, t1, { type: 'nodeTitle', wt: 'b', c: pal.navy, one: true, va: 'middle' });
  kit.text(s, e.text, tx, ty + t1 + 0.04, tw, t2 + 0.04, { type: 'nodeText', c: pal.body, max: 2 });
}
module.exports.node = node;
