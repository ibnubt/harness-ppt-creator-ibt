// The OpenAI connection shared by the picture maker and the audience check.
// Settings come from the environment first, then .env in the repo root. The key is never printed.
const fs = require('fs'), path = require('path');

const ROOT = path.join(__dirname, '..');
const DEFAULTS = { OPENAI_BASE_URL: 'https://api.openai.com/v1', OPENAI_IMAGE_MODEL: 'gpt-image-2.6-sunburst', OPENAI_IMAGE_QUALITY: 'high', OPENAI_REVIEW_MODEL: 'gpt-6.2-sol' };

function settings() {
  const file = path.join(ROOT, '.env'), env = {};
  if (fs.existsSync(file)) for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?(OPENAI_\w+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  const get = k => process.env[k] || env[k] || DEFAULTS[k];
  return { key: get('OPENAI_API_KEY'), base: get('OPENAI_BASE_URL').replace(/\/+$/, ''), model: get('OPENAI_IMAGE_MODEL'), quality: get('OPENAI_IMAGE_QUALITY'), reviewModel: get('OPENAI_REVIEW_MODEL') };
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
    req.setTimeout(timeout, () => req.destroy(new Error(`tidak ada jawaban setelah ${Math.round(timeout / 60e3)} menit`)));
    req.on('error', reject).end(data);
  });
}

/** `modelVar`: the setting to check when the model is not found */
function explain(status, err = {}, modelVar = 'OPENAI_IMAGE_MODEL') {
  if (status === 401) return 'API key ditolak. Periksa OPENAI_API_KEY di .env';
  if (status === 403) return 'akses ditolak. Model OpenAI bisa meminta verifikasi organisasi: platform.openai.com/settings/organization/general';
  if (status === 404) return `model atau alamat API tidak ditemukan. Periksa ${modelVar} dan OPENAI_BASE_URL`;
  if (err.code === 'insufficient_quota') return 'saldo atau kuota API habis. Periksa tagihan di platform.openai.com';
  if (err.code === 'moderation_blocked') return 'ditolak filter konten OpenAI. Ubah uraiannya';
  return `HTTP ${status} ${String(err.message || '').slice(0, 200)}`;
}

/** one request with up to three tries; only rate limits and server errors are tried again. ok(json) -> result or undefined */
async function call(endpoint, body, ok, { modelVar, timeout } = {}) {
  const { key, base } = settings();
  for (let attempt = 1; ; attempt++) {
    let r;
    try { r = await post(base + endpoint, key, body, timeout); } catch (e) { throw new Error(`${new URL(base).host} tidak bisa dihubungi (${e.code || e.message})`); }
    const err = r.json.error || {};
    if (r.status === 200) { const got = ok(r.json); if (got !== undefined) return got; throw new Error('jawaban API tidak berisi yang diminta'); }
    const wait = (r.status === 429 && err.code !== 'insufficient_quota') || r.status >= 500;
    if (!wait || attempt === 3) throw new Error(explain(r.status, err, modelVar));
    await new Promise(done => setTimeout(done, attempt * 8000));
  }
}

module.exports = { settings, post, explain, call };
