// The audience check: would someone who has never seen this deck get each slide at once, or be confused?
// 1. textChecks: rules the build can check on deck.json by itself (acronyms, missing message, density, titles).
// 2. readDeck: a first-time reader sees only the slide pictures, in order, and says what each slide tells them.
//    With OPENAI_API_KEY a vision model is that reader; without one, the task is written out for a fresh agent.
//    The reader never sees deck.json, the sources or the intended messages, so its answer is not anchored on them.
// 3. compare + report: what each slide was meant to say against what was understood, with one fix per slide.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { settings, call } = require('./openai');

/* ---------- 1. rules on deck.json ---------- */

const SKIP = new Set(['notes', 'icon', 'image', 'art', 'photo', 'background', 'page', 'type', 'gen', 'name', 'message', 'hl', 'h', 'w', 'cols', 'size', 'fit', 'from', 'to', 'span', 'system', 'lastHl', 'imgH', 'labelW', 'widths', 'center', 'right', 'highlight', 'sz', 'evenRows', 'decimals', 'kind', 'lampiran']);
const strings = v => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => (SKIP.has(k) ? [] : strings(x))) : []);
// acronyms almost every audience in Indonesia knows; anything else is spelled out once, or listed in deck.known
const KNOWN = new Set(['AI', 'PDF', 'GPS', 'CCTV', 'SMS', 'USB', 'TV', 'IT', 'PT', 'UU', 'PP', 'HD', '4G', '5G', 'LTE', 'QR', 'ID', 'OK', 'HP', 'KTP', 'NPWP', 'WIB', 'WITA', 'WIT', 'PIN', 'CEO', 'RI', 'TI', 'KB', 'MB', 'GB', 'TB', 'PB', 'KM', 'KG', 'CM', 'MM']);
const ROMAN = /^[IVXLC]+$/;
const WORDS_MAX = 100;

const titleOf = c => [].concat(c.title || []).join(' ').trim();
const intended = c => c.message || [titleOf(c), c.subtitle].filter(Boolean).join('. ');

function textChecks(deck) {
  const out = [], slides = deck.slides || [], known = new Set([...(deck.known || []), ...KNOWN]);
  const content = slides.map((c, i) => [c, i + 1]).filter(([c]) => c.page === 'content');

  // acronyms: spelled out where they first appear, as "Kerangka Acuan Kerja (KAK)" or "KAK (Kerangka Acuan Kerja)"
  const first = new Map(), explained = new Set();
  slides.forEach((c, i) => strings(c).forEach(t => {
    for (const m of t.matchAll(/\(([A-Z][A-Za-z0-9]*[A-Z0-9])\)/g)) explained.add(m[1]);
    for (const m of t.matchAll(/\b([A-Z][A-Z0-9]{1,5})\s+\((?=[A-Za-z][a-z])/g)) explained.add(m[1]);
    for (const m of t.matchAll(/\b[A-Z][A-Z0-9]*[A-Z][A-Z0-9]*\b/g)) {
      const a = m[0];
      if (a.length > 6 || ROMAN.test(a) || known.has(a) || first.has(a)) continue;
      first.set(a, { slide: i + 1, ok: explained.has(a) || new RegExp(`\\(${a}\\)|\\b${a}\\s+\\(`).test(t) });
    }
  }));
  const bad = [...first].filter(([, f]) => !f.ok);
  if (bad.length) out.push(`deck singkatan: ${bad.map(([a, f]) => `${a} (s${f.slide})`).join(', ')} belum dijelaskan saat pertama muncul. Tulis kepanjangannya sekali, mis. "Kerangka Acuan Kerja (KAK)", atau tulis di "known" kalau audiens sudah paham`);

  // every content slide has the one sentence the audience must take away
  const noMsg = content.filter(([c]) => !c.message).map(([, n]) => 's' + n);
  if (noMsg.length) out.push(`deck pesan: ${noMsg.join(' ')} belum punya "message", satu kalimat yang harus ditangkap audiens. Tulis dulu pesannya, baru susun bloknya`);

  for (const [c, n] of content) {
    if (c.lampiran) continue;
    const words = strings(c).join(' ').split(/\s+/).filter(Boolean).length;
    if (words > WORDS_MAX) out.push(`s${n} padat: ${words} kata (batas ${WORDS_MAX}). Audiens yang baru melihat tidak sempat membaca semuanya: pecah jadi dua slide atau ringkas. Untuk tabel rujukan, beri slide "lampiran": true`);
  }
  const seen = new Map();
  for (const [c, n] of content) { const t = titleOf(c).toLowerCase(); if (!t) continue; if (seen.has(t)) out.push(`s${n} judul: sama dengan judul s${seen.get(t)}; audiens mengira slidenya terulang`); else seen.set(t, n); }
  if (content.length >= 10 && !slides.some(c => c.page === 'divider')) out.push(`deck bagian: ${content.length} slide isi tanpa pembatas bagian; audiens sulit tahu sedang di bagian mana`);
  slides.forEach((c, i) => strings(c).forEach(t => { if (/^isi:/i.test(t.trim())) out.push(`s${i + 1} isian: "${t.slice(0, 50)}" belum diisi`); }));
  return out;
}

/* ---------- 2. the first-time reader ---------- */

const CHUNK = 8;
const READ_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['slides'],
  properties: { slides: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['no', 'captured', 'look_first', 'confusing', 'unknown_terms', 'clarity'], properties: {
    no: { type: 'integer' }, captured: { type: 'string' }, look_first: { type: 'string' },
    confusing: { type: 'array', items: { type: 'string' } }, unknown_terms: { type: 'array', items: { type: 'string' } }, clarity: { type: 'integer' },
  } } } },
};
const DECK_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['about', 'ask', 'remember', 'most_confusing'],
  properties: { about: { type: 'string' }, ask: { type: 'string' }, remember: { type: 'array', items: { type: 'string' } }, most_confusing: { type: 'string' } },
};
const MATCH_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['slides', 'deck'],
  properties: {
    slides: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['no', 'match', 'fix'], properties: { no: { type: 'integer' }, match: { type: 'string', enum: ['sama', 'sebagian', 'beda'] }, fix: { type: 'string' } } } },
    deck: { type: 'object', additionalProperties: false, required: ['match', 'fix'], properties: { match: { type: 'string', enum: ['sama', 'sebagian', 'beda'] }, fix: { type: 'string' } } },
  },
};

const persona = deck => deck.audience || 'peserta rapat dari pihak klien';
const readerRules = deck => `Anda adalah ${persona(deck)}. Anda melihat presentasi ini untuk pertama kali di ruang rapat. Anda tidak tahu dokumen sumbernya, tidak kenal istilah internal penyusunnya, dan setiap slide tampil sekitar 30 detik.

Untuk setiap slide, jawab jujur sebagai audiens itu:
- captured: satu kalimat, pesan yang Anda tangkap dari slide ini. Kalau tidak menangkap apa-apa, tulis "tidak jelas".
- look_first: bagian slide yang pertama kali Anda lihat.
- confusing: yang membuat Anda ragu atau bingung, misalnya istilah, singkatan, angka tanpa satuan atau pembanding, gambar yang tidak berhubungan dengan isinya, urutan baca, teks terlalu banyak atau terlalu kecil untuk dibaca dari kursi Anda. Kosongkan kalau tidak ada. Jangan menilai selera warna atau gaya.
- unknown_terms: istilah atau singkatan yang tidak Anda pahami.
- clarity: 1 sampai 5. 5 = langsung paham dalam 30 detik, 4 = paham, 3 = paham setelah membaca ulang, 2 = ragu, 1 = tidak paham.

Jangan menebak maksud penyusun. Tulis yang benar-benar Anda tangkap, dalam ${deck.lang === 'en' ? 'bahasa Inggris' : 'bahasa Indonesia'} yang singkat.`;

const dataUrl = f => `data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}`;
const chat = (messages, schema, name) => call('/chat/completions', { model: settings().reviewModel, messages, response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } } }, j => {
  const m = j.choices && j.choices[0] && j.choices[0].message;
  if (m && m.refusal) throw new Error('model menolak membaca: ' + String(m.refusal).slice(0, 160));
  try { return m && m.content ? JSON.parse(m.content) : undefined; } catch { return undefined; }
}, { modelVar: 'OPENAI_REVIEW_MODEL', timeout: 5 * 60e3 });

/** the reader goes through the slides in order, CHUNK at a time, remembering what it took from the earlier ones */
async function readWithModel(deck, pics, log) {
  const read = [];
  for (let i = 0; i < pics.length; i += CHUNK) {
    const part = pics.slice(i, i + CHUNK), before = read.map(r => `Slide ${r.no}: ${r.captured}`).join('\n');
    log(`  pembaca baru: slide ${i + 1}-${i + part.length} dari ${pics.length}`);
    const content = [{ type: 'text', text: `${before ? `Yang sudah Anda tangkap dari slide sebelumnya:\n${before}\n\n` : ''}Sekarang slide ${i + 1} sampai ${i + part.length}.` }];
    part.forEach((f, j) => content.push({ type: 'text', text: `Slide ${i + j + 1}:` }, { type: 'image_url', image_url: { url: dataUrl(f), detail: 'high' } }));
    const r = await chat([{ role: 'system', content: readerRules(deck) }, { role: 'user', content }], READ_SCHEMA, 'bacaan_slide');
    for (let j = 0; j < part.length; j++) read.push(r.slides.find(s => s.no === i + j + 1) || { no: i + j + 1, captured: 'tidak dijawab', look_first: '', confusing: [], unknown_terms: [], clarity: 0 });
  }
  const notes = read.map(r => `Slide ${r.no}: ${r.captured}${r.confusing.length ? ` (bingung: ${r.confusing.join('; ')})` : ''}`).join('\n');
  const d = await chat([{ role: 'system', content: readerRules(deck) }, { role: 'user', content: `Presentasi sudah selesai. Ini catatan Anda per slide:\n${notes}\n\nJawab sebagai audiens yang sama:\n- about: satu kalimat, presentasi ini tentang apa.\n- ask: apa yang diminta atau diharapkan dari Anda setelah presentasi ini. Tulis "tidak jelas" kalau tidak ada.\n- remember: tiga hal yang paling Anda ingat.\n- most_confusing: satu hal yang paling membingungkan. Kosongkan kalau tidak ada.` }], DECK_SCHEMA, 'kesan_deck');
  return { slides: read, deck: d, by: settings().reviewModel };
}

/** without a key: the same task, written out for a fresh agent or a new chat that has not seen deck.json */
function writeTask(deck, pics, dir) {
  const work = path.join(dir, 'out', 'periksa'), rel = f => path.relative(work, f);
  fs.mkdirSync(work, { recursive: true });
  const md = `# Tugas pembaca baru

Berikan tugas ini kepada pembaca yang **belum pernah melihat deck ini**: subagent baru, atau percakapan baru dengan AI lain. Jangan berikan deck.json, dokumen sumber, atau catatan penyusun. Pembaca hanya melihat gambar slide di bawah, sesuai urutan.

## Peran dan pertanyaan

${readerRules(deck)}

Setelah semua slide, jawab juga untuk presentasi secara keseluruhan:
- about: satu kalimat, presentasi ini tentang apa.
- ask: apa yang diminta atau diharapkan dari Anda. Tulis "tidak jelas" kalau tidak ada.
- remember: tiga hal yang paling Anda ingat.
- most_confusing: satu hal yang paling membingungkan.

## Gambar slide (urut)

${pics.map((f, i) => `${i + 1}. ${rel(f)}`).join('\n')}

## Simpan jawabannya

Simpan sebagai \`out/periksa/jawaban.json\`, lalu jalankan lagi \`node bin/deck.js periksa <folder>\`:

\`\`\`json
{
  "slides": [ { "no": 1, "captured": "...", "look_first": "...", "confusing": [], "unknown_terms": [], "clarity": 4 } ],
  "deck": { "about": "...", "ask": "...", "remember": ["...", "...", "..."], "most_confusing": "" }
}
\`\`\`
`;
  fs.writeFileSync(path.join(work, 'tugas.md'), md);
  return path.join(work, 'tugas.md');
}

/* ---------- 3. intended against understood ---------- */

async function compareWithModel(deck, read) {
  const slides = (deck.slides || []).map((c, i) => ({ no: i + 1, page: c.page, title: titleOf(c), intended: intended(c), ...pick(read.slides[i]) }));
  const r = await chat([
    { role: 'system', content: 'Anda memeriksa apakah audiens menangkap pesan yang dimaksud penyusun presentasi. Untuk setiap slide: match "sama" kalau intinya sama, "sebagian" kalau hanya sebagian atau sedikit melenceng, "beda" kalau berbeda atau tidak tertangkap. fix: satu perbaikan konkret pada slide itu (judul, istilah, angka, susunan, atau gambar) supaya pesan yang dimaksud tertangkap dan kebingungan audiens hilang; kosongkan kalau match "sama" dan tidak ada kebingungan. Untuk deck: bandingkan tujuan deck dengan kesimpulan audiens. Bahasa Indonesia, singkat.' },
    { role: 'user', content: JSON.stringify({ tujuan_deck: deck.purpose || '(tidak ditulis)', kesimpulan_audiens: read.deck, slides }) },
  ], MATCH_SCHEMA, 'cocok_pesan');
  return r;
}
const pick = r => (r ? { captured: r.captured, confusing: r.confusing, unknown_terms: r.unknown_terms, clarity: r.clarity } : {});

/** warnings and the report. Without `match` (manual route) only the reader's own scores count. */
function report(deck, read, match, dir, src) {
  const warnings = [], slides = deck.slides || [], m = n => (match ? match.slides.find(x => x.no === n) : null);
  const rows = slides.map((c, i) => {
    const r = read.slides[i] || {}, k = m(i + 1) || {}, n = i + 1, low = c.page === 'content' && !c.lampiran ? 3 : 2;
    const bad = k.match === 'beda' || (r.clarity && r.clarity <= low);
    if (bad) warnings.push(`s${n} audiens: pembaca menangkap "${String(r.captured || '').slice(0, 90)}" (nilai ${r.clarity}/5${k.match ? `, ${k.match}` : ''}). ${k.fix || (r.confusing || [])[0] || ''}`.trim());
    return { n, c, r, k, bad, unsure: !bad && (k.match === 'sebagian' || (r.clarity <= 4 && (r.confusing || []).length > 0)) };
  });
  const d = read.deck || {};
  if (/tidak jelas/i.test(d.ask || '')) warnings.push('deck audiens: pembaca tidak tahu apa yang diminta darinya setelah presentasi. Tulis permintaan atau langkah berikutnya di slide penutup atau ringkasan');
  if (match && match.deck && match.deck.match === 'beda') warnings.push(`deck audiens: kesimpulan pembaca berbeda dari tujuan deck. ${match.deck.fix}`);

  const line = r => [r.captured && `- Ditangkap: ${r.captured}`, (r.confusing || []).length && `- Bingung: ${r.confusing.join('; ')}`, (r.unknown_terms || []).length && `- Istilah tidak dipahami: ${r.unknown_terms.join(', ')}`].filter(Boolean).join('\n');
  let md = `# Pemeriksaan audiens: ${deck.title || ''}\n\nPembaca: ${persona(deck)}, belum pernah melihat deck ini. ${src}.\nDiperiksa ${new Date().toISOString().slice(0, 16).replace('T', ' ')}.\n\n`;
  md += `## Kesimpulan pembaca\n\n- Tentang: ${d.about || '-'}\n- Yang diminta dari saya: ${d.ask || '-'}\n- Yang saya ingat: ${(d.remember || []).join('; ') || '-'}\n- Paling membingungkan: ${d.most_confusing || '-'}\n`;
  if (deck.purpose) md += `- Tujuan deck menurut penyusun: ${deck.purpose}${match && match.deck ? ` (${match.deck.match}${match.deck.fix ? `: ${match.deck.fix}` : ''})` : ''}\n`;
  const block = (head, list) => (list.length ? `\n## ${head}\n\n${list.map(x => `### s${x.n} ${titleOf(x.c) || x.c.page}\n\n- Dimaksud: ${intended(x.c) || '-'}\n${line(x.r)}\n- Nilai: ${x.r.clarity || '-'}/5${x.k.match ? `, ${x.k.match}` : ''}${x.k.fix ? `\n- **Perbaikan:** ${x.k.fix}` : ''}`).join('\n\n')}\n` : '');
  md += block('Membingungkan, perbaiki dulu', rows.filter(x => x.bad));
  md += block('Tertangkap sebagian', rows.filter(x => x.unsure));
  const fine = rows.filter(x => !x.bad && !x.unsure);
  if (fine.length) md += `\n## Langsung tertangkap\n\n${fine.map(x => `- s${x.n} ${titleOf(x.c) || x.c.page}: ${x.r.captured || ''}${(x.r.confusing || []).length ? ` (catatan: ${x.r.confusing.join('; ')})` : ''}`).join('\n')}\n`;
  if (!match) md += '\nPesan yang dimaksud dan yang ditangkap belum dibandingkan oleh model. Bandingkan sendiri untuk setiap slide di atas, lalu perbaiki slide yang tidak sama.\n';
  fs.writeFileSync(path.join(dir, 'out', 'periksa-audiens.md'), md);
  return { warnings, bad: rows.filter(x => x.bad).length, unsure: rows.filter(x => x.unsure).length };
}

/** a fingerprint of what the audience sees, so a check made on an older version is not taken for the current one */
const stamp = deck => crypto.createHash('sha1').update(JSON.stringify((deck.slides || []).map(c => { const { notes, message, ...rest } = c; return rest; }))).digest('hex').slice(0, 12);

/** the whole check. pics: slide pictures in order. Returns { warnings, state, file } */
async function checkAudience(deck, pics, dir, { log = console.log, manual } = {}) {
  const work = path.join(dir, 'out', 'periksa'), answer = path.join(work, 'jawaban.json'), saved = path.join(work, 'hasil.json');
  fs.mkdirSync(work, { recursive: true });
  if (pics.length !== (deck.slides || []).length) throw new Error(`ada ${pics.length} gambar slide untuk ${(deck.slides || []).length} slide; jalankan build tanpa --fast dulu`);
  let read, match = null, src;
  if (!manual && settings().key) {
    log(`Pemeriksaan audiens: ${pics.length} slide dibaca ${settings().reviewModel} sebagai ${persona(deck)}`);
    read = await readWithModel(deck, pics, log);
    match = await compareWithModel(deck, read);
    src = `Dibaca oleh ${read.by}, yang hanya melihat gambar slide`;
  } else if (fs.existsSync(answer) && fs.statSync(answer).mtimeMs > Math.max(...pics.map(f => fs.statSync(f).mtimeMs))) {
    read = JSON.parse(fs.readFileSync(answer, 'utf8'));
    if (!Array.isArray(read.slides)) throw new Error('out/periksa/jawaban.json tidak berisi "slides"');
    read.slides = (deck.slides || []).map((_, i) => read.slides.find(s => s.no === i + 1) || {});
    src = 'Dibaca oleh pembaca baru lewat out/periksa/tugas.md';
  } else {
    const task = writeTask(deck, pics, dir);
    return { warnings: [], state: 'tugas', file: task };
  }
  const r = report(deck, read, match, dir, src);
  fs.writeFileSync(saved, JSON.stringify({ stamp: stamp(deck), read, match, bad: r.bad, unsure: r.unsure }, null, 1));
  return { warnings: r.warnings, state: r.bad ? 'bingung' : 'jelas', bad: r.bad, unsure: r.unsure, file: path.join(dir, 'out', 'periksa-audiens.md') };
}

/** the last check, if it was made on what the deck shows now */
function lastCheck(deck, dir) {
  const f = path.join(dir, 'out', 'periksa', 'hasil.json');
  if (!fs.existsSync(f)) return null;
  const h = JSON.parse(fs.readFileSync(f, 'utf8'));
  return { ...h, current: h.stamp === stamp(deck) };
}

module.exports = { textChecks, checkAudience, lastCheck, intended, strings };
