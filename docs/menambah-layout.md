# Menambah layout atau blok

## Layout baru

Layout adalah contoh slide yang tersusun dari blok yang sudah ada. Tidak perlu menulis kode.

1. Buat folder `layouts/<nama>/`. Pakai nama yang menjelaskan isinya, misalnya `dua-tabel`.
2. Tulis `slide.json`:

   ```json
   {
     "group": "4 perbandingan",
     "about": "Dua tabel berdampingan",
     "use": "Membandingkan dua kelompok data",
     "slide": { "page": "content", "title": ["Judul", "baris kedua"], "message": "Satu kalimat pesannya", "blocks": [] }
   }
   ```

   `about` menjelaskan bentuknya, `use` menjelaskan kapan dipakai. Angka di depan `group` mengatur urutan di galeri.
3. Jalankan `npm test`, lalu `node bin/deck.js gallery layouts --only <nama>` untuk membuat `preview.jpg`.
4. Lihat `preview.jpg` sebelum menyimpannya ke repo. Tes hanya memeriksa ukuran dan posisi, bukan keindahannya.

Pakai isi contoh yang netral. Nama klien, angka asli, dan tangkapan layar aplikasi internal tidak boleh masuk ke repo.

Cara paling cepat: buat slide di sebuah deck sampai hasilnya pas, salin objek slide itu ke `slide.json`, lalu ganti isinya dengan contoh netral.

## Blok baru

Buat blok baru kalau bentuknya belum bisa disusun dari blok yang ada. Satu blok adalah satu file di `engine/blocks/`, dan langsung dikenali tanpa didaftarkan.

```js
module.exports = {
  about: 'Kutipan: satu kalimat dan sumbernya',
  fields: { quote: 'isi kutipan', by: 'nama dan jabatan' },
  async draw(kit, s, b, x, y, w, h) {
    kit.text(s, b.quote, x, y, w, h - 0.4, { type: 'leadText', wt: 'sb', c: kit.pal.navy, va: 'middle' });
    kit.text(s, b.by, x, y + h - 0.35, w, 0.35, { type: 'text', c: kit.pal.muted });
  },
};
```

- `x, y, w, h` adalah ruang di dalam kartu, dalam inci. Kartu dan labelnya sudah digambar.
- Tambahkan `bare: () => true` kalau blok tidak memakai kartu.
- Supaya harness bisa menyusunnya dari isi, blok boleh memiliki `prefer(kit, b, H)`, lebar yang diinginkan dalam inci, dan `need(kit, b, w)`, tinggi yang dibutuhkan isinya pada lebar `w`. Tanpa keduanya, blok mengisi ruang yang tersisa. Blok yang harus selebar slide (diagram, garis waktu) dimasukkan ke `WIDE` di `engine/layout.js`.
- Ambil warna dari `kit.pal` dan ukuran huruf dari `type` di `engine/tokens.js`, supaya semua design ikut menyesuaikan.
- Setiap blok harus punya contoh di `layouts/`. `npm test` gagal kalau belum ada.
