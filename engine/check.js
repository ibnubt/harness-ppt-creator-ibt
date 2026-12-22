// Checks run on every build, so mistakes show up before anyone opens PowerPoint.
const { W, H } = require('./tokens').GRID;

/** text that overlaps, leaves the slide, or leaves its card */
function checkPlacement(boxes) {
  const out = [];
  for (const [n, bs] of Object.entries(boxes)) bs.forEach((a, i) => {
    const say = m => out.push(`s${n} posisi: ${m}`), A = a.area, e = 0.03;
    if (a.free) return;
    if (a.x < -0.01 || a.y < -0.01 || a.x + a.w > W + 0.01 || a.y + a.h > H + 0.01) say(`"${a.t}" keluar dari slide`);
    else if (A && (a.x < A.x - e || a.y < A.y - e || a.x + a.w > A.x + A.w + e || a.y + a.h > A.y + A.h + e)) say(`"${a.t}" keluar dari ruang kartunya: singkat teksnya, atau beri blok itu "h" lebih besar`);
    bs.slice(i + 1).forEach(b => {
      if (b.free) return;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 0.04 && oy > 0.04) say(`"${a.t}" menimpa "${b.t}"`);
    });
  });
  return out;
}

/** rules for the deck as a whole */
function checkDeck(slides) {
  const out = [], bars = [];
  slides.forEach((c, i) => {
    if (c.takeaway) bars.push('s' + (i + 1));
    const leads = (c.columns || []).flatMap(k => k.blocks || []).filter(b => b.type === 'lead').length;
    if (leads > 1) out.push(`s${i + 1} fokus: ${leads} panel gelap (lead) di satu slide; cukup satu`);
  });
  if (bars.length > 2) out.push(`deck fokus: takeaway dipakai di ${bars.length} slide (${bars.join(' ')}); paling banyak 2`);
  // the arrangement of blocks should follow each slide's content; three identical arrangements in a row means it does not
  const blocksOf = c => (c.columns ? c.columns.flatMap(k => k.blocks || []) : c.blocks || []);
  const shape = c => (c.page !== 'content' ? null : c.columns ? c.columns.map(k => (k.blocks || []).map(b => b.type).join('+')).join(' | ') : (c.blocks || []).map(b => b.type).join('+'));
  for (let i = 2; i < slides.length; i++) {
    const a = shape(slides[i - 2]);
    if (a && a === shape(slides[i - 1]) && a === shape(slides[i])) out.push(`s${i + 1} ragam: s${i - 1} sampai s${i + 1} memakai susunan blok yang sama (${a}); susun ulang sesuai isi slide`);
  }
  // most slides only cards and tables: the content was poured into one form instead of shown in its own shape
  const content = slides.filter(c => c.page === 'content' && !c.lampiran), PLAIN = new Set(['tiles', 'table', 'text', 'lead']);
  const plain = content.filter(c => blocksOf(c).length && blocksOf(c).every(b => PLAIN.has(b.type)));
  if (content.length >= 6 && plain.length / content.length > 0.5) out.push(`deck ragam: ${plain.length} dari ${content.length} slide isi hanya berisi kartu, tabel, atau teks. Tunjukkan isi dengan bentuknya: angka (stat, kpis, chart), urutan (phases, timeline, schedule), hubungan (hub, tree, arch, lanes), perbandingan (compare), atau gambar`);
  // the same picture on two slides
  const pics = new Map(), key = v => (v && typeof v === 'object' ? (v.gen ? 'gen:' + v.gen : null) : typeof v === 'string' ? v : null);
  slides.forEach((c, i) => { const walk = (v, k) => { if (['art', 'image', 'photo'].includes(k) && key(v)) { const p = key(v); if (!pics.has(p)) pics.set(p, new Set()); pics.get(p).add(i + 1); } else if (v && typeof v === 'object' && !v.gen) Object.entries(v).forEach(([kk, x]) => walk(x, kk)); }; walk(c); });
  for (const [p, at] of pics) if (at.size > 1) out.push(`deck ragam: gambar yang sama di ${[...at].map(n => 's' + n).join(' ')} (${p.replace(/^gen:/, '').slice(0, 50)}); tiap slide sebaiknya punya gambarnya sendiri`);
  return out;
}

/** text copied from a layout sample and never replaced */
function checkSamples(slides, samples) {
  const out = [];
  slides.forEach((c, i) => {
    const seen = new Set(), walk = v => { if (typeof v === 'string') { if (samples.has(v)) seen.add(v); } else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => k !== 'notes' && walk(x)); };
    walk(c);
    seen.forEach(t => out.push(`s${i + 1} contoh: "${t.slice(0, 60)}" masih isi contoh layout; ganti dengan isi deck ini`));
  });
  return out;
}

/** typing slips and number formats of the wrong language */
function checkWriting(texts, lang) {
  const out = new Set(), say = (t, m) => out.add(`teks ${m}: "${t.slice(0, 70)}"`);
  for (const raw of texts) {
    const t = raw.replace(/https?:\S+|\b[\w.-]+@[\w.-]+|\b\w+\.(com|id|co|net|org)\b/g, '');
    if (/[a-zA-Z)][,;](?=[A-Za-z])/.test(t)) say(raw, 'tanpa spasi setelah koma');
    if (/[a-z]{2}\.(?=[A-Z][a-z])/.test(t)) say(raw, 'tanpa spasi setelah titik');
    if (/\S {2,}\S/.test(t)) say(raw, 'spasi ganda');
    if (/ [,.;:!?](\s|$)/.test(t)) say(raw, 'spasi sebelum tanda baca');
    if (lang === 'en') {
      if (/\b\d{1,3}(\.\d{3})+\b(?![,.]\d)/.test(t)) say(raw, 'pemisah ribuan Indonesia di deck Inggris');
      if (/\b\d+,\d{1,2}\s?%/.test(t)) say(raw, 'koma desimal di deck Inggris');
    } else {
      if (/\b\d{1,3}(,\d{3})+\b(?![,.]\d)/.test(t)) say(raw, 'pemisah ribuan Inggris (pakai 1.234)');
      if (/\b\d+\.\d{1,2}\s?%/.test(t)) say(raw, 'titik desimal (pakai 89,2%)');
    }
  }
  return [...out];
}
module.exports = { checkPlacement, checkDeck, checkWriting, checkSamples };
