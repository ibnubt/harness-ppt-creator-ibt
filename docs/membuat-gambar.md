# Membuat ilustrasi dan gambar latar

Gambar dibuat oleh model gambar OpenAI. Perlu `OPENAI_API_KEY` di file `.env`, dan setiap gambar memakai saldo API Anda.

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

Ilustrasi yang bisa dipakai deck lain, pindahkan ke `assets/illustrations/`.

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
