# Deck Harness

Membuat PowerPoint dari file data. Isi slide ditulis di `deck.json`, sedangkan tata letak, ukuran huruf, jarak, dan warna diatur oleh harness. Hasilnya file `.pptx` yang teks, tabel, dan grafiknya tetap bisa diedit.

![Contoh layout](docs/galeri-layout.jpg)

Semua contoh dengan ukuran lebih besar ada di [docs/galeri.md](docs/galeri.md).

## Mulai

| Kebutuhan | Dipakai untuk | Wajib? |
|---|---|---|
| Node.js 18 ke atas | Semua perintah | Ya |
| Font Aptos, dari Microsoft PowerPoint | Mengukur teks saat build | Ya |
| **OpenAI API key** | Membuat ilustrasi dan gambar latar baru | Hanya untuk perintah `image` |
| macOS, Microsoft PowerPoint, poppler (`brew install poppler`) | PDF dan gambar semua slide | Tidak, pakai `--fast` |

```bash
git clone https://github.com/ibnubt/harness-ppt-creator-ibt.git
cd harness-ppt-creator-ibt
npm install
cp .env.example .env                                    # lalu isi OPENAI_API_KEY
node bin/deck.js list                                   # layout, design, dan blok yang tersedia
node bin/deck.js new perkenalan --title "Perkenalan Solusi" --from sampul,ringkasan,alur-per-pihak,penutup
node bin/deck.js build perkenalan --fast                # PowerPoint saja, beberapa detik
node bin/deck.js build perkenalan                       # ditambah PDF dan gambar semua slide
```

Hasilnya ada di `decks/perkenalan/out/`. Buka `overview.jpg` untuk melihat semua slide sekaligus.

Untuk mencoba design lain tanpa mengubah isi:

```bash
node bin/deck.js build perkenalan --design hijau-energi
```

## OpenAI API key

Gambar baru dibuat dengan model gambar OpenAI, jadi perlu API key dan ada biaya pemakaian di akun OpenAI Anda. Membuat PowerPoint dari gambar yang sudah ada tidak memerlukan key.

1. Buat key di [platform.openai.com/api-keys](https://platform.openai.com/api-keys) dan pastikan akunnya punya saldo. Langganan ChatGPT tidak termasuk saldo API.
2. Salin `.env.example` menjadi `.env`, lalu isi `OPENAI_API_KEY`.
3. Tulis gambar yang dibutuhkan di `images.json`, lalu jalankan `node bin/deck.js image <folder>`.

Cara menulis `images.json` dan pilihan tanpa API key ada di [docs/membuat-gambar.md](docs/membuat-gambar.md).

File `.env` sudah dikecualikan dari git. Jangan menulis key di `deck.json`, `images.json`, atau file lain yang ikut ke repo.

## Isi repo

| Folder | Isi |
|---|---|
| `layouts/` | Contoh slide siap pakai. Satu folder untuk satu layout: `slide.json` dan `preview.jpg` |
| `designs/` | Tampilan: warna, gambar latar, gaya ikon. Satu folder untuk satu design |
| `brands/` | Logo kiri dan kanan. Hanya `brands/contoh` yang masuk repo |
| `assets/` | Ilustrasi dan contoh layar yang bisa dipakai semua deck |
| `decks/` | Deck yang sedang dikerjakan. Tidak masuk repo |
| `prompts/` | Prompt dan gaya gambar untuk OpenAI |
| `engine/` | Program pembuat slide. `engine/pages` untuk jenis halaman, `engine/blocks` untuk isi kartu |
| `docs/` | Panduan dan galeri |

## Menulis deck.json

```json
{
  "title": "Perkenalan Solusi",
  "lang": "id",
  "design": "biru-kristal",
  "brand": "contoh",
  "tagline": "Nama Aplikasi",
  "footer": { "left": "Perkenalan Solusi | Desember 2026", "right": "PENGADAAN • VENDOR • TAGIHAN" },
  "slides": [
    {
      "page": "content",
      "title": ["Baris pertama", "Baris kedua berwarna"],
      "columns": [
        { "w": 8, "blocks": [{ "type": "table", "columns": ["A", "B"], "rows": [["1", "2"]] }] },
        { "w": 4, "blocks": [{ "type": "lead", "icon": "target", "text": "Pesan utama" }] }
      ],
      "notes": "Catatan untuk pembicara"
    }
  ]
}
```

- `page` berisi `cover`, `divider`, `content`, atau `closing`.
- `w` adalah perbandingan lebar kolom, bukan ukuran inci.
- Dalam satu kolom, blok disusun dari atas ke bawah. `h` mengatur perbandingan tingginya.
- Gambar dicari di folder deck dulu, lalu di `assets/`. Contoh: `"illustrations/workshop.png"`.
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

## Menambah layout, blok, atau design

- [Menambah layout atau blok](docs/menambah-layout.md)
- [Menambah design](docs/menambah-design.md)
- [Membuat ilustrasi dan gambar latar](docs/membuat-gambar.md)
- [Aturan design](docs/aturan-design.md)

Setelah menambah sesuatu, jalankan `npm test`. Perintah ini membangun semua layout di semua design dan harus selesai tanpa peringatan.

## Kendala umum

- **Huruf terlihat berbeda.** Harness memakai Aptos, bawaan Microsoft 365. Di komputer tanpa Aptos, PowerPoint menggantinya dengan huruf lain.
- **"Aptos" tidak ditemukan saat build.** Ukuran teks dihitung dari file Aptos di aplikasi PowerPoint. Kalau lokasinya berbeda, isi `DECK_FONT_DIR` dengan folder file hurufnya.
- **Ekspor PDF gagal dengan kode -9074.** PowerPoint sedang menampilkan dialog. Simpan dan tutup semua presentasi, buka ulang PowerPoint, lalu build lagi.
- **PowerPoint tidak mengeluarkan error, tetapi PDF tidak ada.** Ada elemen yang tidak bisa diekspor. Periksa slide grafik terlebih dahulu.
- **`image` gagal dengan "akses ditolak".** OpenAI bisa meminta [verifikasi organisasi](https://help.openai.com/en/articles/10910291-api-organization-verification) sebelum model gambar boleh dipakai.
- **Bukan macOS.** `build --fast` dan `npm test` tetap bisa dipakai asalkan `DECK_FONT_DIR` diisi. PDF disimpan manual dari PowerPoint.
