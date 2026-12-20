// .pptx -> PDF (Microsoft PowerPoint, macOS) -> slide pictures and one overview picture.
const fs = require('fs'), path = require('path'), sharp = require('sharp'), { execFileSync } = require('child_process');

/** returns the slide pictures; `width` in pixels */
function toPictures(pptx, dir, width = 1200) {
  fs.mkdirSync(dir, { recursive: true });
  const pdf = path.join(dir, path.basename(pptx, '.pptx') + '.pdf');
  try { execFileSync('zsh', [path.join(__dirname, 'export_pdf_mac.sh'), pptx, pdf], { stdio: 'pipe' }); } catch (e) { throw new Error('ekspor PDF gagal: ' + (e.stdout || e.message)); }
  fs.readdirSync(dir).filter(f => /^slide-\d+\.jpg$/.test(f)).forEach(f => fs.unlinkSync(path.join(dir, f)));
  execFileSync('pdftoppm', ['-jpeg', '-jpegopt', 'quality=88', '-scale-to-x', String(width), '-scale-to-y', '-1', pdf, path.join(dir, 'slide')]);
  return { pdf, slides: fs.readdirSync(dir).filter(f => /^slide-\d+\.jpg$/.test(f)).sort().map(f => path.join(dir, f)) };
}
/** one picture with every slide, `cols` per row, optional captions */
async function overview(files, out, { cols = 4, w = 440, captions } = {}) {
  const h = Math.round(w * 9 / 16), cap = captions ? 26 : 0, g = 10, rows = Math.ceil(files.length / cols), parts = [];
  for (let i = 0; i < files.length; i++) {
    const left = g + (i % cols) * (w + g), top = g + Math.floor(i / cols) * (h + cap + g);
    parts.push({ input: await sharp(files[i]).resize(w, h).toBuffer(), left, top: top + cap });
    if (captions) parts.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${cap}"><text x="0" y="18" font-family="Helvetica, Arial" font-size="15" fill="#17284A">${captions[i].replace(/&/g, '&amp;')}</text></svg>`), left, top });
  }
  await sharp({ create: { width: cols * (w + g) + g, height: rows * (h + cap + g) + g, channels: 3, background: '#ffffff' } }).composite(parts).jpeg({ quality: 86 }).toFile(out);
}
module.exports = { toPictures, overview };
