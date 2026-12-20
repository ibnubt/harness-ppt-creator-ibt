# Menambah design

Satu design adalah satu folder di `designs/` berisi `design.json` dan gambar latar.

```json
{
  "about": "Pola kristal biru muda di atas, kartu putih",
  "status": "pilihan",
  "colors": { "accent": "1C97D6", "accent2": "6CCBF2", "tint": "E6F5FC" },
  "icons": "duotone",
  "footer": "soft",
  "background": "bg.jpg"
}
```

| Isian | Arti |
|---|---|
| `status` | `disetujui` kalau sudah dipakai di deck yang disetujui, selain itu `pilihan` |
| `colors.accent` | Baris kedua judul, label kartu, garis aksen |
| `colors.accent2` | Versi lebih terang, untuk ikon dan grafik |
| `colors.tint` | Versi paling muda, untuk lingkaran ikon |
| `icons` | `duotone` atau `line` |
| `footer` | `soft` (gelombang tipis) atau `line` (garis) |

`colors` juga bisa mengganti warna dasar lain, misalnya `navy` dan `blue` untuk panel gelap. `type` bisa mengganti ukuran huruf. Daftar lengkapnya ada di `engine/tokens.js`.

## Gambar latar

Ukuran 1920 x 1080 piksel, format JPG, di bawah 200 KB. Motif hanya di bagian atas kanan. Sisi kiri atas dan bagian tengah ke bawah harus hampir putih, karena di situ judul dan kartu diletakkan.

Latar bisa dibuat dengan perintah `image` (perlu OpenAI API key, lihat [membuat-gambar.md](membuat-gambar.md)). Tulis suasananya di `decks/coba/images.json`:

```json
{ "backgrounds": [{ "name": "hutan-pagi", "motif": "a misty pine forest at sunrise, soft green and gold light" }] }
```

```bash
node bin/deck.js image coba
mkdir -p designs/hutan-pagi
cp decks/coba/images/hutan-pagi.jpg designs/hutan-pagi/bg.jpg
```

Aturan komposisinya sudah ada di `prompts/background.txt`, jadi `motif` cukup berisi suasana dan warnanya.

## Memeriksa

```bash
npm test
node bin/deck.js gallery designs --only <nama>
```

Lihat `designs/<nama>/preview.jpg`. Judul harus mudah dibaca, logo tidak tenggelam di motif, dan tidak ada garis potong antara motif dan area putih.
