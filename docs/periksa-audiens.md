# Pemeriksaan audiens

Pertanyaannya: kalau audiens belum pernah melihat deck ini, apakah mereka langsung menangkap isinya, atau bingung?

Penyusun deck sulit menjawabnya sendiri karena sudah tahu maksud setiap slide. Karena itu, pemeriksaan ini dilakukan oleh pembaca yang hanya melihat gambar slide, sesuai urutan, tanpa `deck.json`, dokumen sumber, atau catatan penyusun.

## Yang ditulis di deck.json

```json
{
  "audience": "manajer operasional klien yang belum pernah melihat sistem ini",
  "purpose": "Audiens setuju menjalankan uji coba di satu cabang",
  "known": ["GPS", "SOP"],
  "slides": [
    { "page": "content", "title": ["...", "..."], "message": "Satu kalimat yang harus ditangkap audiens dari slide ini", "blocks": [] }
  ]
}
```

- `audience`: peran yang dimainkan pembaca.
- `purpose`: dibandingkan dengan kesimpulan pembaca di akhir deck.
- `known`: singkatan yang sudah dipahami audiens, sehingga tidak perlu dijelaskan.
- `message`: dibandingkan dengan pesan yang ditangkap pembaca dari slide itu.

## Dua lapis pemeriksaan

**Aturan, setiap build.** Tanpa API dan tanpa biaya:

| Peringatan | Artinya |
|---|---|
| `singkatan` | Singkatan belum dijelaskan saat pertama muncul. Tulis sekali seperti "Kerangka Acuan Kerja (KAK)", atau masukkan ke `known` |
| `pesan` | Slide isi belum punya `message` |
| `padat` | Lebih dari 100 kata. Pecah atau ringkas; tabel rujukan diberi `"lampiran": true` |
| `judul` | Dua slide berjudul sama |
| `bagian` | 10 slide isi atau lebih tanpa pembatas bagian |

**Pembaca baru, setiap build lengkap** (`build` tanpa `--fast`, atau `periksa`):

1. Pembaca melihat slide 8 demi 8 sesuai urutan dan mengingat yang sudah ditangkap dari slide sebelumnya.
2. Untuk tiap slide ia menuliskan pesan yang ia tangkap, bagian yang pertama dilihat, yang membingungkan, istilah yang tidak dipahami, dan nilai kejelasan 1 sampai 5.
3. Di akhir ia menyimpulkan: deck ini tentang apa, apa yang diminta darinya, tiga hal yang ia ingat, dan yang paling membingungkan.
4. Pesan yang dimaksud (`message`) dibandingkan dengan yang ditangkap. Setiap slide diberi nilai sama, sebagian, atau beda, beserta satu saran perbaikan.

Hasilnya ada di `out/periksa-audiens.md`, dikelompokkan menjadi *Membingungkan, perbaiki dulu*, *Tertangkap sebagian*, dan *Langsung tertangkap*. Slide dianggap membingungkan kalau nilainya 3 atau kurang (2 untuk sampul, pembatas, dan penutup) atau pesannya beda. Slide itu masuk ke daftar peringatan `audiens` dan ke STATUS di akhir build.

## Dengan dan tanpa API key

- **Dengan `OPENAI_API_KEY`**: pembacanya model OpenAI yang bisa membaca gambar (`OPENAI_REVIEW_MODEL`, bawaan `gpt-6.2-sol`). Satu deck 28 slide memerlukan sekitar enam panggilan API.
- **Tanpa key, atau dengan `--manual`**: build menulis `out/periksa/tugas.md`. Berikan file itu dan gambar slidenya kepada pembaca yang belum melihat deck ini: di Claude Code, subagent baru yang hanya boleh membuka file itu; di aplikasi lain, percakapan baru. Simpan jawabannya sebagai `out/periksa/jawaban.json`, lalu jalankan `node bin/deck.js periksa <folder>`. Pada jalur ini perbandingan dengan `message` dilakukan sendiri oleh penyusun.

Hasil pemeriksaan disimpan bersama sidik isi deck. Kalau isi slide berubah setelah diperiksa, STATUS menyebut pemeriksaannya sudah usang.

## Memperbaiki

Perbaiki slidenya, bukan `message`-nya. Yang paling sering diperlukan:

- judul yang menyebut pesan, bukan hanya topik;
- kepanjangan singkatan dan istilah;
- angka dengan satuan dan pembandingnya, dan angka yang sama ditulis sama di semua slide;
- poin yang lebih sedikit, atau slide yang dipecah;
- gambar yang menunjukkan isi slide;
- permintaan yang jelas di slide ringkasan atau langkah berikutnya.
