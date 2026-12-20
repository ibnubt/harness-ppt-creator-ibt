// images.json -> pictures drawn by an OpenAI image model.
// Illustrations are drawn several per sheet (one style, one call) and cut into transparent PNG files.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), sharp = require('sharp');

const ROOT = path.join(__dirname, '..'), PROMPTS = path.join(ROOT, 'prompts');
const DEFAULTS = { OPENAI_BASE_URL: 'https://api.openai.com/v1', OPENAI_IMAGE_MODEL: 'gpt-image-2.6-sunburst', OPENAI_IMAGE_QUALITY: 'high' };
const PER_SHEET = 6;

/** settings from the environment first, then .env in the repo root. The key is never printed. */
function settings() {
  const file = path.join(ROOT, '.env'), env = {};
  if (fs.existsSync(file)) for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?(OPENAI_\w+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  const get = k => process.env[k] || env[k] || DEFAULTS[k];
  return { key: get('OPENAI_API_KEY'), base: get('OPENAI_BASE_URL').replace(/\/+$/, ''), model: get('OPENAI_IMAGE_MODEL'), quality: get('OPENAI_IMAGE_QUALITY') };
}

/** plain http(s) instead of fetch: a drawing can take longer than fetch is willing to wait */
function post(url, key, body, timeout = 10 * 60e3) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body), req = require(url.startsWith('http:') ? 'http' : 'https').request(url, {
      method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
    }, res => {
      const parts = [];
      res.on('data', d => parts.push(d)).on('error', reject).on('end', () => { const text = Buffer.concat(parts).toString(); let json = {}; try { json = JSON.parse(text); } catch { /* not JSON */ } resolve({ status: res.statusCode, json }); });
    });
    req.setTimeout(timeout, () => req.destroy(new Error('tidak ada jawaban setelah 10 menit')));
    req.on('error', reject).end(data);
  });
}
function explain(status, err = {}) {
  if (status === 401) return 'API key ditolak. Periksa OPENAI_API_KEY di .env';
  if (status === 403) return 'akses ditolak. Model gambar OpenAI bisa meminta verifikasi organisasi: platform.openai.com/settings/organization/general';
  if (status === 404) return 'model atau alamat API tidak ditemukan. Periksa OPENAI_IMAGE_MODEL dan OPENAI_BASE_URL';
  if (err.code === 'insufficient_quota') return 'saldo atau kuota API habis. Periksa tagihan di platform.openai.com';
  if (err.code === 'moderation_blocked') return 'ditolak filter konten OpenAI. Ubah uraian gambarnya';
  return `HTTP ${status} ${String(err.message || '').slice(0, 200)}`;
}
async function draw(prompt, size, background) {
  const { key, base, model, quality } = settings();
  for (let attempt = 1; ; attempt++) {
    let r;
    try { r = await post(base + '/images/generations', key, { model, prompt, size, quality, background, output_format: 'png', n: 1 }); } catch (e) { throw new Error(`${new URL(base).host} tidak bisa dihubungi (${e.code || e.message})`); }
    const b64 = r.json.data && r.json.data[0] && r.json.data[0].b64_json, err = r.json.error || {};
    if (r.status === 200 && b64) return { png: Buffer.from(b64, 'base64'), tokens: r.json.usage && r.json.usage.output_tokens };
    if (r.status === 200) throw new Error('jawaban API tidak berisi gambar');
    const wait = (r.status === 429 && err.code !== 'insufficient_quota') || r.status >= 500;   // only these can succeed unchanged
    if (!wait || attempt === 3) throw new Error(explain(r.status, err));
    await new Promise(done => setTimeout(done, attempt * 8000));
  }
}

const template = (file, vars) => fs.readFileSync(path.join(PROMPTS, file), 'utf8').trim().replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const rowsOf = n => { const cols = n === 4 ? 2 : 3; return [...Array(Math.ceil(n / cols))].map((_, i) => Math.min(cols, n - i * cols)); };   // 4 as 2 x 2, else 3 per row
function sheetOf(items, styleName) {
  const file = path.join(PROMPTS, 'styles', styleName + '.txt');
  if (!fs.existsSync(file)) throw new Error(`gaya "${styleName}" tidak ada. Pilihan: ${fs.readdirSync(path.dirname(file)).map(f => f.replace('.txt', '')).join(', ')}`);
  const rows = rowsOf(items.length), wide = Math.max(...rows) > rows.length;
  let k = 0;
  const list = rows.map((n, i) => [`Row ${i + 1}:`, ...items.slice(k, k += n).map((it, j) => `  ${k - n + j + 1}. ${it.subject}`)].join('\n')).join('\n');
  const prompt = template('sheet.txt', { count: items.length, rows: rows.length, shape: rows.map((n, i) => `row ${i + 1} with ${n}`).join(', '), style: fs.readFileSync(file, 'utf8').trim(), list });
  return { items, rows, size: wide ? '1536x1024' : '1024x1024', prompt, id: 'lembar-' + crypto.createHash('sha1').update(prompt).digest('hex').slice(0, 6) };
}

/** cut a foreground profile into `parts` pieces at its widest empty gaps; null when there are too few gaps */
function split(counts, parts, length) {
  const least = Math.max(2, 0.002 * length), gaps = [];
  let lo = counts.findIndex(c => c > least), hi = counts.length;
  if (lo < 0) return null;
  while (counts[hi - 1] <= least) hi--;
  for (let i = lo, from = -1; i < hi; i++) {
    if (counts[i] <= least) { if (from < 0) from = i; } else if (from >= 0) { gaps.push([i - from, (from + i) >> 1]); from = -1; }
  }
  if (gaps.length < parts - 1) return null;
  const cuts = gaps.sort((a, b) => b[0] - a[0]).slice(0, parts - 1).map(g => g[1]).sort((a, b) => a - b), edges = [lo, ...cuts, hi];
  return edges.slice(1).map((e, i) => [edges[i], e]);
}
/** one sheet -> [{ name, png }], in reading order. A white background is cleared from the edges inwards. */
async function cutSheet(file, names, rows) {
  const { data: px, info: { width: W, height: H } } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let clear = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 24) clear++;
  const transparent = clear > 0.05 * W * H;
  const empty = i => px[i + 3] < 24 || (!transparent && px[i] > 236 && px[i + 1] > 236 && px[i + 2] > 236);
  const profile = (x0, x1, y0, y1, byRow) => { const n = Array(byRow ? y1 - y0 : x1 - x0).fill(0); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!empty((y * W + x) * 4)) n[byRow ? y - y0 : x - x0]++; return n; };
  const apart = (found, what) => { if (!found) throw new Error(`${what} di ${path.basename(file)} saling menempel, tidak bisa dipotong. Buat ulang dengan --redo`); return found; };

  const pad = Math.round(0.012 * Math.max(W, H)), out = [];
  const bands = apart(split(profile(0, W, 0, H, true), rows.length, W), 'baris gambar');
  for (const [r, [y0, y1]] of bands.entries()) for (const [a, b] of apart(split(profile(0, W, y0, y1, false), rows[r], y1 - y0), 'gambar')) {
    const ys = split(profile(a, b, y0, y1, true), 1, 0)[0];
    const x0 = Math.max(0, a - pad), x1 = Math.min(W, b + pad), t = Math.max(y0, y0 + ys[0] - pad), u = Math.min(y1, y0 + ys[1] + pad), w = x1 - x0, h = u - t, c = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) px.copy(c, y * w * 4, ((t + y) * W + x0) * 4, ((t + y) * W + x1) * 4);
    if (!transparent) clearWhite(c, w, h);
    const solid = await sharp(c, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
    out.push({ name: names[out.length], png: await sharp(solid).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).png({ palette: true, quality: 92, effort: 8 }).toBuffer() });
  }
  return out;
}
function clearWhite(c, w, h) {
  const white = i => c[i * 4 + 3] < 24 || (c[i * 4] > 236 && c[i * 4 + 1] > 236 && c[i * 4 + 2] > 236), seen = new Uint8Array(w * h), todo = [];
  const visit = i => { if (!seen[i] && white(i)) { seen[i] = 1; todo.push(i); } };
  const around = i => { const x = i % w; return [x > 0 && i - 1, x < w - 1 && i + 1, i >= w && i - w, i < w * (h - 1) && i + w].filter(n => n !== false); };
  for (let x = 0; x < w; x++) { visit(x); visit(w * (h - 1) + x); }
  for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1); }
  while (todo.length) around(todo.pop()).forEach(visit);
  for (let i = 0; i < w * h; i++) {
    if (seen[i]) c[i * 4 + 3] = 0;
    else if (around(i).some(n => seen[n])) { const m = Math.min(c[i * 4], c[i * 4 + 1], c[i * 4 + 2]); if (m > 200) c[i * 4 + 3] = Math.round((255 - m) * 255 / 55); }   // soften the white rim
  }
}
/** every cut-out on a light and a dark card, to check the edges by eye */
async function preview(files, out) {
  const w = 230, g = 12, cols = Math.min(3, files.length), parts = [];
  for (const [i, f] of files.entries()) for (const [j, bg] of ['#F3F7FC', '#0D2E6B'].entries()) {
    const left = g + (i % cols) * (2 * w + 3 * g) + j * (w + g), top = g + Math.floor(i / cols) * (w + g);
    parts.push({ input: await sharp({ create: { width: w, height: w, channels: 3, background: bg } }).composite([{ input: await sharp(f).resize(w - 24, w - 24, { fit: 'inside' }).toBuffer() }]).png().toBuffer(), left, top });
  }
  await sharp({ create: { width: cols * (2 * w + 3 * g), height: Math.ceil(files.length / cols) * (w + g) + g, channels: 3, background: '#fff' } }).composite(parts).jpeg({ quality: 88 }).toFile(out);
}

/** draws what images.json lists and what is not there yet; `redo`: names to draw again; `promptOnly`: write the prompts, call nothing */
async function makeImages(spec, dir, { redo = [], promptOnly, log = console.log } = {}) {
  const out = path.join(dir, 'images'), work = path.join(out, 'lembar'), ill = spec.illustrations || [], bgs = spec.backgrounds || [], names = [...ill, ...bgs].map(i => i.name);
  for (const i of [...ill.map(i => [i.name, i.subject, 'subject']), ...bgs.map(b => [b.name, b.motif, 'motif'])]) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(i[0] || '')) throw new Error(`nama gambar "${i[0]}": pakai huruf kecil, angka, dan tanda hubung`);
    if (!i[1]) throw new Error(`gambar "${i[0]}" belum punya "${i[2]}"`);
  }
  const twice = names.find((n, i) => names.indexOf(n) !== i), unknown = redo.find(n => !names.includes(n));
  if (twice) throw new Error(`nama gambar "${twice}" dipakai dua kali`);
  if (unknown) throw new Error(`--redo: "${unknown}" tidak ada di images.json`);
  const png = n => path.join(out, n + '.png'), jpg = n => path.join(out, n + '.jpg'), due = file => i => redo.includes(i.name) || !fs.existsSync(file(i.name));

  const want = ill.filter(due(png)), count = Math.ceil(want.length / PER_SHEET), each = Math.ceil(want.length / count), jobs = [];
  for (let i = 0; i < count; i++) jobs.push(sheetOf(want.slice(i * each, (i + 1) * each), spec.style || 'isometrik'));
  for (const b of bgs.filter(due(jpg))) jobs.push({ bg: b, size: '1536x1024', prompt: template('background.txt', { motif: b.motif }), id: 'latar-' + b.name });
  if (!jobs.length) { log('Semua gambar sudah ada. Untuk menggambar ulang: --redo nama1,nama2'); return []; }
  fs.mkdirSync(work, { recursive: true });
  for (const j of jobs) {
    j.raw = path.join(work, j.id + '.png');
    fs.writeFileSync(path.join(work, j.id + '.txt'), j.prompt + '\n');
    j.have = fs.existsSync(j.raw) && !(j.bg ? [j.bg] : j.items).some(i => redo.includes(i.name));   // saved by hand, or left from a run that stopped
  }
  const rel = f => path.relative(process.cwd(), f), todo = jobs.filter(j => !j.have);
  if (promptOnly) { todo.forEach(j => log(`${rel(path.join(work, j.id + '.txt'))} -> simpan gambarnya sebagai ${path.basename(j.raw)}`)); return []; }
  if (todo.length && !settings().key) throw new Error('OPENAI_API_KEY belum diisi. Salin .env.example menjadi .env lalu isi key-nya, atau pakai --prompt untuk menggambar lewat ChatGPT');
  if (todo.length) log(`${todo.length} gambar diminta ke ${settings().model}, biasanya 1-4 menit`);

  const results = await Promise.allSettled(jobs.map(async j => {
    if (!j.have) { const r = await draw(j.prompt, j.size, j.bg ? 'opaque' : 'transparent'); fs.writeFileSync(j.raw, r.png); if (r.tokens) log(`${j.id}: ${r.tokens} token gambar`); }
    if (j.bg) { await sharp(j.raw).resize(1920, 1080, { fit: 'cover', position: 'top' }).jpeg({ quality: 82 }).toFile(jpg(j.bg.name)); return [jpg(j.bg.name)]; }
    const cuts = await cutSheet(j.raw, j.items.map(i => i.name), j.rows), files = cuts.map(c => png(c.name));
    cuts.forEach((c, i) => fs.writeFileSync(files[i], c.png));
    await preview(files, path.join(work, j.id + '-cek.jpg'));
    log(`periksa hasil potongan: ${rel(path.join(work, j.id + '-cek.jpg'))}`);
    return files;
  }));
  const made = results.flatMap(r => r.value || []), why = results.map(r => r.reason && r.reason.message).filter(Boolean), failed = new Set(why).size === 1 ? [why[0]] : results.map((r, i) => r.reason && `${jobs[i].id}: ${r.reason.message}`).filter(Boolean);
  made.forEach(f => log(rel(f)));
  if (failed.length) throw new Error(failed.join('\n       '));
  return made;
}
module.exports = { makeImages, cutSheet, rowsOf };
