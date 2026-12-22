# Membuat ilustrasi dan gambar latar

Gambar dibuat oleh model gambar OpenAI. Perlu `OPENAI_API_KEY` di file `.env`, dan setiap gambar memakai saldo API Anda.

## Cara utama: tulis langsung di deck.json

Setiap gambar dibuat untuk isi slidenya. Tulis permintaannya di isian gambar mana pun (`art`, `image`, `art` pada takeaway):

```json
{ "page": "divider", "title": "Solusi", "art": { "gen": "an operator at a desk in front of a video wall with camera views and a map" } }
```

- Sebutkan 2 sampai 4 benda nyata yang menggambarkan isi slide itu, dalam bahasa Inggris.
- Tambahkan `"name": "ruang-kendali"` kalau ingin nama file sendiri. Tanpa `name`, nama dibuat dari kata-katanya.
- `node bin/deck.js build <folder>` (tanpa `--fast`) menggambar semua permintaan yang belum ada, paling banyak 6 per lembar dengan satu gaya, lalu memasangnya. `node bin/deck.js image <folder>` melakukan bagian gambarnya saja. Hasilnya `images/<name>.png`.
- Gaya diatur dengan `"imageStyle"` di bagian atas deck.json (bawaan `isometrik`).
- Selama gambar belum dibuat, slide menampilkan kotak putus-putus bertuliskan "Gambar belum dibuat" dan uraiannya, dan STATUS di akhir build menyebutkan gambar mana yang belum ada.

Gambar di `layouts/_gambar/` hanya untuk contoh layout dan tidak tampil di deck klien. Gambar sendiri, misalnya tangkapan layar, disimpan di folder deck lalu ditulis namanya: `"image": "layar/form.png"`.

## Cara lain: images.json

Untuk gambar latar, atau kalau daftar gambar ingin ditulis terpisah.

## 1. Tulis images.json

Simpan di folder deck, misalnya `decks/perkenalan/images.json`:

```json
{
  "style": "isometrik",
  "illustrations": [
    { "name": "gudang", "subject": "a warehouse worker checking boxes on a shelf, a tablet with a checklist next to it" },
    { "name": "rapat", "subject": "two people at a round table reviewing a blank document, a wall chart behind them" }
  ],
  "backgrounds": [
    { "name": "hutan-pagi", "motif": "a misty pine forest at sunrise, soft green and gold light" }
  ]
}
```

- Sebutkan 2 sampai 4 benda nyata di `subject`. Kata abstrak seperti "manajemen proyek" menghasilkan gambar yang terlalu umum.
- Tulis dalam bahasa Inggris, hasilnya lebih tepat.
- Sampai 6 ilustrasi digambar dalam satu lembar, lalu dipotong otomatis menjadi PNG transparan. Daftarkan semua kebutuhan sekaligus supaya gayanya seragam dan lebih hemat.

## 2. Jalankan

```bash
node bin/deck.js image perkenalan
```

Hasilnya ada di `decks/perkenalan/images/`. Pakai di `deck.json` dengan `"image": "images/gudang.png"`. Untuk gambar latar satu slide, pakai `"background": "images/hutan-pagi.jpg"`.

Buka file `-cek.jpg` di `images/lembar/`. Pastikan urutannya benar, tidak ada yang terpotong, dan tidak ada tepi putih.

Gambar yang sudah ada tidak dibuat lagi. Untuk mengulang yang kurang bagus:

```bash
node bin/deck.js image perkenalan --redo gudang
```


## Tanpa API key

```bash
node bin/deck.js image perkenalan --prompt
```

Perintah ini menulis prompt ke `images/lembar/`. Tempel isinya ke ChatGPT, simpan gambarnya dengan nama yang disebutkan, lalu jalankan `node bin/deck.js image perkenalan` untuk memotongnya.

## Pengaturan di .env

| Isian | Arti |
|---|---|
| `OPENAI_API_KEY` | Wajib. Dibuat di [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| `OPENAI_IMAGE_MODEL` | Bawaan `gpt-image-2.6-sunburst`. Untuk hasil lebih cepat: `gpt-image-2.6-flare` |
| `OPENAI_IMAGE_QUALITY` | Bawaan `high`. Pakai `low` untuk coba-coba karena lebih murah |
| `OPENAI_BASE_URL` | Hanya diisi kalau memakai layanan perantara yang kompatibel dengan OpenAI |

Biayanya dihitung dari token gambar, yang ditampilkan setelah gambar selesai. Tarif terbaru ada di [halaman harga OpenAI](https://developers.openai.com/api/docs/pricing).

## Gaya baru

Satu gaya adalah satu file teks di `prompts/styles/`. Tambahkan misalnya `prompts/styles/garis.txt`, lalu tulis `"style": "garis"`. Pakai satu gaya saja dalam satu deck.
