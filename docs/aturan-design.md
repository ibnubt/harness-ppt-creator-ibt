# Aturan design

Aturan ini berasal dari masukan selama design `biru-kristal` dipakai. Sebagian besar sudah dijaga oleh harness.

## Dijaga harness

- Huruf isi minimal 11 pt. Kalau teks tidak muat, singkat kalimatnya.
- Jarak di dalam kartu sama di keempat sisi, dan teks tidak menyentuh tepi kartu.
- Teks pada blok di tengah kartu dihitung supaya seimbang atas dan bawah.
- Panel gelap (`lead`) paling banyak satu per slide, dan bilah pesan (`takeaway`) paling banyak di dua slide per deck.
- Logo dipasang dari file asli.
- Kolom, lebar, tinggi, dan jumlah kolom kartu dihitung dari isi. Gambar contoh layout tidak tampil di deck klien.
- Singkatan yang belum dijelaskan, slide tanpa `message`, slide lebih dari 100 kata, dan judul kembar dilaporkan.
- Setiap build lengkap ditutup dengan pemeriksaan audiens oleh pembaca yang belum pernah melihat deck ini ([periksa-audiens.md](periksa-audiens.md)).

## Dijaga penulis

- Satu slide untuk satu pesan. Judul sudah menyebutkan pesannya.
- Bagian atas slide hanya berisi judul, subjudul, dan logo. Tidak ada foto, angka, tab, atau nomor halaman di sana.
- Susunan blok mengikuti isi slide. Contoh di `layouts/` hanya contoh, bukan template: jumlah kolom, lebar, dan tinggi ditentukan dari banyaknya isi. Build memberi peringatan `ragam` kalau tiga slide berturut-turut bersusunan sama, dan `contoh` kalau masih ada teks contoh.
- Isi ditunjukkan dengan bentuknya: angka dengan `stat` atau `chart`, sebelum dan sesudah dengan `compare`, platform dan modulnya dengan `hub`, struktur dengan `tree`, sistem dengan `arch`, waktu dengan `timeline` atau `schedule`. Kartu dan tabel bukan bentuk bawaan untuk semua isi.
- Tangkapan layar dipotong ke bagian yang dibahas supaya terbaca dari belakang ruangan.
- Ilustrasi dibuat untuk isi slidenya (`{ "gen": ... }`), satu gaya dalam satu deck. Tidak memakai emoji.
- Kepanjangan singkatan ditulis saat pertama muncul. Angka yang sama ditulis sama di semua slide.
- Angka dan fakta punya sumber. Yang belum pasti ditulis di catatan pembicara.
