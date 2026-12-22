const NONE = { type: 'none' };
module.exports = {
  about: 'Tabel asli PowerPoint (bisa diedit). Tinggi baris mengikuti isinya',
  fields: {
    columns: '[judul kolom]', rows: '[[sel]]', widths: '[lebar relatif]', highlight: 'indeks kolom yang ditonjolkan (angka, atau [angka] untuk judulnya saja)',
    center: '[indeks kolom rata tengah]', right: '[indeks kolom rata kanan]', sz: 'ukuran teks (bawaan 12)', evenRows: 'true: semua baris sama tinggi',
  },
  // the width each column wants: its longest cell, wrapped at about 28 characters
  prefer(kit, b) {
    const rows = [b.columns || [], ...(b.rows || [])], n = (b.columns || []).length, sz = kit.type.table[0];
    const col = i => Math.max(1.1, Math.min(3.4, Math.max(...rows.map(r => kit.widthOf(String(r[i] ?? '').replace(/\*\*/g, '').slice(0, 30), sz, 'b'))) + 0.2));
    const want = [...Array(n).keys()].reduce((a, i) => a + col(i), 0) + 0.36;
    return want > 8 ? null : want;
  },
  need(kit, b, w) {
    const head = b.columns || [], rows = [head, ...(b.rows || [])], wr = b.widths || head.map(() => 1), ws = wr.reduce((a, v) => a + v, 0), z = kit.type.table[0];
    return rows.reduce((a, r, ri) => a + Math.max(...r.map((t, i) => kit.linesOf(kit.parse(String(t ?? '')).map(q => ({ ...q, wt: !ri || !i || q.b ? 'b' : 'r' })), z, w * wr[i] / ws - 0.12) * z * 1.2 * 1.05 / 72 + 0.06)) * 1.12, 0);
  },
  async draw(kit, s, b, x, y, w, h) {
    const { pal } = kit, min = kit.type.table[1], head = b.columns || [], rows = [head, ...(b.rows || [])];
    const wr = b.widths || head.map(() => 1), ws = wr.reduce((a, v) => a + v, 0), colW = wr.map(v => w * v / ws);
    const only = Array.isArray(b.highlight), isHl = i => (only ? b.highlight.includes(i) : i === b.highlight);
    const needs = z => rows.map((r, ri) => Math.max(...r.map((t, i) =>
      kit.linesOf(kit.parse(String(t ?? '')).map(q => ({ ...q, wt: !ri || !i || q.b ? 'b' : 'r' })), z, colW[i] - 0.12) * z * 1.2 * 1.05 / 72 + 0.06)));
    const full = z => { const n = needs(z); return (b.evenRows ? Math.max(...n) * n.length : n.reduce((a, v) => a + v, 0)) > h + 0.01; };
    let sz = b.sz || kit.type.table[0];
    while (sz > min && full(sz)) sz -= 0.5;
    if (full(sz)) kit.warn('muat', 'tabel terlalu penuh: kurangi baris atau kata');
    else if (sz < kit.MIN_BODY) kit.warn('kecil', `tabel turun ke ${sz} pt (batas ${kit.MIN_BODY} pt): kurangi baris atau kata`);
    const n = needs(sz), k = Math.min(1.6, h / n.reduce((a, v) => a + v, 0));
    const rowH = b.evenRows ? n.map(() => Math.min(0.56, h / rows.length)) : n.map(v => v * k);
    const align = i => ((b.center || []).includes(i) ? 'center' : (b.right || []).includes(i) ? 'right' : 'left');
    const data = rows.map((r, ri) => r.map((t, i) => {
      const hd = ri === 0, c = hd ? pal.white : !only && isHl(i) ? pal.accent : i === 0 ? pal.navy : pal.body;
      const runs = kit.parse(String(t ?? ''), pal.accent).map(q => ({ text: q.t, options: { bold: hd || !!q.b || i === 0, color: hd ? pal.white : q.c || c } }));
      return {
        text: runs.length ? runs : [{ text: ' ', options: {} }],
        options: { fill: { color: hd ? (isHl(i) ? pal.accent : pal.navy) : ri % 2 ? pal.soft : pal.white }, fontSize: sz, fontFace: kit.fonts.regular, valign: 'middle', align: align(i), margin: [0.02, 0.06, 0.02, 0.06], border: [NONE, NONE, { pt: 0.75, color: pal.line }, NONE] },
      };
    }));
    s.addTable(data, { x, y, w, colW, rowH });
    kit.texts.push(...rows.flat().map(t => String(t ?? '')));
  },
};
