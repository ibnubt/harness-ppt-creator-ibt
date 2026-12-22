# Deck Harness

Membuat PowerPoint dari file data. Isi slide dan bentuk isinya ditulis di `deck.json`; harness menyusun kolom, lebar, tinggi, ukuran huruf, dan warna dari isi itu. Gambar dibuat sesuai isi tiap slide, dan setiap build lengkap ditutup dengan pemeriksaan audiens: pembaca yang belum pernah melihat deck ini menyebutkan apa yang ia tangkap dari tiap slide. Hasilnya file `.pptx` yang teks, tabel, dan grafiknya tetap bisa diedit.

Agent AI (Claude Code, Codex, Antigravity, Cursor) membaca alur kerjanya di [AGENTS.md](AGENTS.md).

![Contoh layout](docs/galeri-layout.jpg)

Semua contoh dengan ukuran lebih besar ada di [docs/galeri.md](docs/galeri.md).

## Mulai

| Kebutuhan | Dipakai untuk | Wajib? |
|---|---|---|
| Node.js 18 ke atas | Semua perintah | Ya |
| Font Aptos, dari Microsoft PowerPoint | Mengukur teks saat build | Ya |
| **OpenAI API key** | Membuat gambar sesuai isi slide, dan pembaca baru pada pemeriksaan audiens | Tidak. Tanpa key, gambar menjadi kotak penanda dan pemeriksaan audiens dilakukan lewat `out/periksa/tugas.md` |
| macOS, Microsoft PowerPoint, poppler (`brew install poppler`) | PDF dan gambar semua slide | Tidak, pakai `--fast` |

```bash
git clone https://github.com/ibnubt/harness-ppt-creator-ibt.git
cd harness-ppt-creator-ibt
npm install
cp .env.example .env                                    # lalu isi OPENAI_API_KEY
node bin/deck.js list                                   # layout, design, dan blok yang tersedia
node bin/deck.js new perkenalan --title "Perkenalan Solusi"   # kerangka kosong, isi semua "isi: ..."
node bin/deck.js build perkenalan --fast                # PowerPoint saja, beberapa detik
node bin/deck.js build perkenalan                       # gambar, PDF, gambar slide, pemeriksaan audiens
```

Hasilnya ada di `decks/perkenalan/out/`. Buka `overview.jpg` untuk melihat semua slide sekaligus, dan `periksa-audiens.md` untuk hasil pemeriksaan audiens. Baris terakhir build menuliskan `STATUS: SIAP`, atau daftar yang masih harus dibereskan.

Contoh deck lengkap: [examples/pemantauan-armada/deck.json](examples/pemantauan-armada/deck.json).

Untuk mencoba design lain tanpa mengubah isi:

```bash
node bin/deck.js build perkenalan --design hijau-energi
```

## OpenAI API key

Key dipakai untuk dua hal, dan keduanya memakai saldo API di akun OpenAI Anda:

- **Gambar.** Setiap `{ "gen": "..." }` di `deck.json` digambar oleh model gambar OpenAI, paling banyak 6 per lembar.
- **Pembaca baru.** Model OpenAI yang bisa membaca gambar melihat semua gambar slide sekali per build lengkap.

1. Buat key di [platform.openai.com/api-keys](https://platform.openai.com/api-keys) dan pastikan akunnya punya saldo. Langganan ChatGPT tidak termasuk saldo API.
2. Salin `.env.example` menjadi `.env`, lalu isi `OPENAI_API_KEY`.
3. `node bin/deck.js build <folder>` membuat gambar yang belum ada, lalu menjalankan pemeriksaan audiens.

Tanpa key, PowerPoint tetap jadi. Pilihan tanpa key ada di [docs/membuat-gambar.md](docs/membuat-gambar.md) dan [docs/periksa-audiens.md](docs/periksa-audiens.md).

File `.env` sudah dikecualikan dari git. Jangan menulis key di `deck.json`, `images.json`, atau file lain yang ikut ke repo.

## Isi repo

| Folder | Isi |
|---|---|
| `layouts/` | Contoh slide. Satu folder untuk satu layout: `slide.json` dan `preview.jpg`. Contoh, bukan template |
| `layouts/_gambar/` | Ilustrasi dan contoh layar untuk contoh layout saja. Tidak dipakai di deck klien |
| `examples/` | Contoh deck lengkap |
| `designs/` | Tampilan: warna, gambar latar, gaya ikon. Satu folder untuk satu design |
| `brands/` | Logo kiri dan kanan. Hanya `brands/contoh` yang masuk repo |
| `decks/` | Deck yang sedang dikerjakan. Tidak masuk repo |
| `prompts/` | Prompt dan gaya gambar untuk OpenAI |
| `engine/` | Program pembuat slide. `engine/pages` untuk jenis halaman, `engine/blocks` untuk isi kartu, `engine/layout.js` menyusun blok dari isinya, `engine/review.js` pemeriksaan audiens |
| `docs/` | Panduan dan galeri |

## Menulis deck.json

```json
{
  "title": "Perkenalan Solusi",
  "lang": "id",
  "audience": "manajer operasional klien yang belum pernah melihat sistem ini",
  "purpose": "Audiens setuju menjalankan uji coba di satu cabang",
  "known": ["GPS"],
  "design": "biru-kristal",
  "brand": "contoh",
  "tagline": "Nama Aplikasi",
  "footer": { "left": "Perkenalan Solusi | Desember 2026", "right": "PENGADAAN • VENDOR • TAGIHAN" },
  "slides": [
    {
      "page": "content",
      "title": ["Setelah Keluar Gudang,", "Truk Tidak Terlihat"],
      "message": "Hari ini posisi truk hanya diketahui lewat telepon; dengan sistem semuanya terlihat langsung.",
      "blocks": [
        { "type": "compare", "left": { "label": "Hari ini", "items": ["..."] }, "right": { "label": "Dengan sistem", "items": ["..."] } },
        { "type": "picture", "image": { "gen": "a dispatcher on the phone looking at a paper map", "name": "operator-telepon" } }
      ],
      "notes": "Catatan untuk pembicara"
    }
  ]
}
```

- `audience`, `purpose`, dan `known` dipakai pemeriksaan audiens: siapa yang menonton, apa yang harus mereka putuskan, dan singkatan yang sudah mereka pahami.
- `page` berisi `cover`, `divider`, `content`, atau `closing`.
- `message` adalah satu kalimat yang harus ditangkap audiens dari slide itu. Tidak tampil di slide.
- `blocks` berisi blok slide itu. Harness menyusun kolom, lebar, tinggi, dan jumlah kolom kartu dari isinya. Kalau perlu mengatur sendiri, pakai `columns` dengan `w` (perbandingan lebar kolom) dan `h` (perbandingan tinggi blok).
- Gambar ditulis sebagai uraian isi slide: `{ "gen": "2-4 benda dalam bahasa Inggris", "name": "nama-file" }`. Build menggambarnya kalau ada API key. File gambar sendiri (misalnya tangkapan layar) disimpan di folder deck.
- Slide tabel rujukan yang memang padat diberi `"lampiran": true`.
- Contoh di `layouts/` bukan template. Bentuk isi dan blok yang cocok ada di [AGENTS.md](AGENTS.md).
- Nama ikon mengikuti [Lucide](https://lucide.dev/icons), misalnya `file-check`.
- Semua isian tiap halaman dan blok tampil di `node bin/deck.js list`.

## Logo

Buat folder `brands/<nama>/` berisi file logo dan `brand.json`:

```json
{ "left": "left.png", "right": "right.png", "leftHeight": 0.34, "rightHeight": 0.44 }
```

Tinggi logo dalam inci. Lalu tulis `"brand": "<nama>"` di `deck.json`. File logo dipasang apa adanya, warnanya tidak diubah.

## Peringatan saat build

Harness memeriksa setiap slide dan menyebutkan nomor slidenya, misalnya `s10 posisi: ...`.

| Peringatan | Artinya |
|---|---|
| `muat` | Teks tidak muat. Singkat teksnya |
| `kecil` | Huruf di bawah 11 pt, sulit dibaca saat dipresentasikan |
| `posisi` | Elemen bertumpuk, keluar slide, atau keluar dari kartunya |
| `jumlah` | Isi terlalu banyak, sisanya tidak digambar |
| `isian` | Nama isian, blok, atau halaman salah tulis |
| `ikon`, `jadwal` | Nama ikon tidak ada, atau periode jadwal di luar kolom |
| `fokus`, `teks` | Penekanan terlalu banyak, atau penulisan perlu dicek |
| `ragam`, `contoh` | Susunan slide seragam, gambar yang sama dipakai dua kali, atau teks contoh layout belum diganti |
| `pesan` | Slide isi belum punya `message` |
| `singkatan` | Singkatan belum dijelaskan saat pertama muncul |
| `padat` | Lebih dari 100 kata di satu slide |
| `judul`, `bagian` | Dua slide berjudul sama, atau banyak slide tanpa pembatas bagian |
| `audiens` | Pembaca baru bingung atau menangkap pesan lain dari slide itu |

## Pemeriksaan audiens

Pertanyaannya: kalau audiens belum pernah melihat deck ini, apakah mereka langsung menangkap isinya atau bingung?

Setiap build lengkap memberikan gambar slide, sesuai urutan, kepada pembaca yang belum pernah melihat deck ini. Pembaca hanya melihat gambarnya, tidak melihat `deck.json` atau dokumen sumber. Untuk tiap slide ia menuliskan pesan yang ia tangkap, yang membingungkan, istilah yang tidak ia pahami, dan nilai kejelasan 1 sampai 5. Hasilnya dibandingkan dengan `message` tiap slide, dan setiap slide yang meleset diberi satu saran perbaikan di `out/periksa-audiens.md`. Rincian: [docs/periksa-audiens.md](docs/periksa-audiens.md).

## Menambah layout, blok, atau design

- [Menambah layout atau blok](docs/menambah-layout.md)
- [Menambah design](docs/menambah-design.md)
- [Membuat ilustrasi dan gambar latar](docs/membuat-gambar.md)
- [Pemeriksaan audiens](docs/periksa-audiens.md)
- [Aturan design](docs/aturan-design.md)

Setelah menambah sesuatu, jalankan `npm test`. Perintah ini membangun semua layout di semua design dan harus selesai tanpa peringatan.

## Kendala umum

- **Huruf terlihat berbeda.** Harness memakai Aptos, bawaan Microsoft 365. Di komputer tanpa Aptos, PowerPoint menggantinya dengan huruf lain.
- **"Aptos" tidak ditemukan saat build.** Ukuran teks dihitung dari file Aptos di aplikasi PowerPoint. Kalau lokasinya berbeda, isi `DECK_FONT_DIR` dengan folder file hurufnya.
- **Ekspor PDF gagal dengan kode -9074.** PowerPoint sedang menampilkan dialog. Simpan dan tutup semua presentasi, buka ulang PowerPoint, lalu build lagi.
- **PowerPoint tidak mengeluarkan error, tetapi PDF tidak ada.** Ada elemen yang tidak bisa diekspor. Periksa slide grafik terlebih dahulu.
- **`image` atau pemeriksaan audiens gagal dengan "akses ditolak".** OpenAI bisa meminta [verifikasi organisasi](https://help.openai.com/en/articles/10910291-api-organization-verification) sebelum modelnya boleh dipakai.
- **Pemeriksaan audiens gagal dengan "model tidak ditemukan".** Isi `OPENAI_REVIEW_MODEL` di `.env` dengan model OpenAI yang bisa membaca gambar dan tersedia di akun Anda.
- **Bukan macOS.** `build --fast` dan `npm test` tetap bisa dipakai asalkan `DECK_FONT_DIR` diisi. PDF disimpan manual dari PowerPoint.
