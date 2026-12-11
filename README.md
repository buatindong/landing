# Buatin Dong — landing page dinamis

Versi baru dari [`buatindong/pertama`](https://github.com/buatindong/pertama). Isi halaman (produk, harga, link, teks, donasi, papan request, testimoni) tidak lagi ditulis di dalam `index.html`, tapi diatur dari **halaman admin tersembunyi** dan disimpan di Netlify Blobs. Setelah disimpan, perubahan langsung tayang tanpa deploy ulang.

```
public/
  index.html            beranda
  app.mjs               mengisi beranda dari /api/config
  tentang/index.html    halaman Tentang (diisi oleh tentang.mjs)
  produk/index.html     katalog /produk/ dan detail /produk/<id>/ (diisi oleh produk.mjs)
  produk-ui.mjs         label, harga, tombol, peraga produk (dipakai beranda & halaman produk)
  umum.mjs              kode bersama: muat pengaturan, header, WhatsApp
  gaya.css              tampilan semua halaman publik
  default-config.mjs    pengaturan bawaan + pembersih data (dipakai browser & server)
  dapur/                HALAMAN ADMIN (tidak ditautkan dari mana pun)
netlify/
  functions/api.mjs     API: baca/simpan pengaturan, login, riwayat, unggah gambar
  lib/penyimpanan.mjs   Netlify Blobs (atau folder lokal saat dev)
scripts/
  dev.mjs               server lokal tanpa akun Netlify
  api.test.mjs          uji API (npm test)
netlify.toml
```

## Deploy ke Netlify

1. Masuk ke [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project → GitHub** → pilih repo `buatindong/landing`.
2. Pengaturan build terisi otomatis dari `netlify.toml` (publish `public`, functions `netlify/functions`). Pilih branch yang mau ditayangkan, lalu **Deploy**.
3. **Wajib:** buka **Site configuration → Environment variables → Add a variable**:
   - `ADMIN_PASSWORD` = kata sandi admin (panjang dan unik, mis. 4–5 kata acak).
   - `ADMIN_SECRET` (opsional) = teks acak panjang, menambah kekuatan token login.
4. Setelah menambah variabel, jalankan **Deploys → Trigger deploy → Deploy site** supaya variabelnya terbaca.
5. Netlify Blobs aktif otomatis, tidak perlu diatur.

Setiap push ke branch yang dipilih akan dideploy ulang otomatis. Data yang disimpan dari admin **tidak** hilang saat deploy ulang.

Domain sendiri: **Domain management → Add a domain**, lalu isi juga *Alamat resmi download* di admin (tab Tampilan umum).

## Halaman admin

Buka `https://<situsmu>/dapur/` lalu masuk dengan `ADMIN_PASSWORD`.

- Halaman ini tidak ditautkan dari situs, diberi `noindex` (meta + header `X-Robots-Tag`), dan tidak bisa di-embed.
- Yang benar-benar melindungi adalah kata sandinya: login dibatasi 8 percobaan salah per 15 menit per IP, token berlaku 12 jam, dan semua token lama otomatis batal kalau `ADMIN_PASSWORD` diganti.
- Mau alamat lain? Ganti nama folder `public/dapur/` (mis. `public/ruang-mesin-7k2/`), lalu ubah juga `for = "/dapur/*"` di `netlify.toml`.

| Tab | Isi |
|---|---|
| **Produk & harga** | Tambah/hapus/duplikat/urutkan produk. Nama, jenis, label, deskripsi, **harga jual, harga coret (diskon otomatis dihitung), catatan harga**, link download / pembelian / Microsoft Store / demo, info rilis (versi, nama file, SHA-256, VirusTotal), dan peraga (daftar rename, tabel Excel, sampul ebook, gambar yang bisa diunggah, atau tanpa peraga). Produk bisa disembunyikan tanpa dihapus. |
| **Tampilan umum** | Nama situs, judul & deskripsi untuk Google, pengumuman di atas halaman (mis. promo), teks hero dan sticky note, judul bagian produk. |
| **Bagian halaman** | Nyalakan/matikan bagian Daftar harga, Kenapa kami, Keamanan, Jasa (dengan harga teks bebas per jasa, mis. "mulai Rp 500 rb"). |
| **WhatsApp & pemesanan** | Nomor WhatsApp dan template pesan `{produk}` / `{harga}`. |
| **Papan request** | Alamat Google Form, entry ID, link CSV (panduan di bawah). |
| **Donasi** | Link Trakteer, unggah gambar QRIS, teks ajakan. |
| **Testimoni** | Hanya testimoni asli dengan izin orangnya. |
| **Tentang** | Halaman `/tentang/`: judul, nama panggilan, foto (opsional, kosong = huruf awal di sticky note), satu kalimat peran, cerita singkat, keahlian, tombol WhatsApp + pesan otomatis, catatan waktu balas, dan tautan lain (email/GitHub/LinkedIn). Bisa dimatikan; tautannya di menu & footer ikut hilang. |
| **Cadangan** | 30 versi terakhir otomatis tersimpan setiap kali menyimpan; bisa dimuat kembali. Ekspor/impor JSON, dan kembali ke bawaan. |

Tombol **Pratinjau** membuka situs dengan isi editor saat ini tanpa menyimpan (hanya di browsermu). Tombol **Simpan** langsung menayangkan.

### Cara tombol produk ditentukan

| Produk | Tombol utama | Tombol lain |
|---|---|---|
| Gratis (harga 0) | Microsoft Store → kalau kosong, link download | "Download langsung" (kalau ada Store + link), "Lihat demo" |
| Berbayar | Microsoft Store → link pembelian → WhatsApp otomatis (`wa.me` + pesan dari template) | "Coba versi gratis" (link download), "Lihat demo" |
| Tidak ada link sama sekali | "Segera tersedia" (nonaktif) + ajakan ke papan request | |

Ajakan traktir setelah klik download hanya muncul untuk produk gratis.

## Mencoba di komputer sendiri

```bash
npm install
```

```bash
ADMIN_PASSWORD=rahasia npm run dev
```

Buka `http://localhost:8888/` dan `http://localhost:8888/dapur/`. Data lokal tersimpan di folder `.data/` (tidak ikut di-commit).

Uji API:

```bash
npm test
```

---

## Menyambungkan papan request ke Google Form + Sheet

Alurnya: pengunjung kirim catatan → masuk ke Google Sheet → kamu centang yang boleh tampil → hanya yang dicentang muncul di papan. Spam dan konten aneh tidak akan pernah tampil tanpa persetujuanmu.

### 1. Buat Google Form

Buat form baru di forms.google.com dengan **5 pertanyaan, urutannya persis seperti ini**, semuanya tipe **Jawaban singkat** kecuali Catatan, dan **tidak ada yang wajib diisi**:

1. `Jenis` — Jawaban singkat
2. `Untuk` — Jawaban singkat
3. `Catatan` — Paragraf
4. `Nama` — Jawaban singkat
5. `Kontak` — Jawaban singkat

Di **Setelan**: matikan pengumpulan alamat email dan matikan "Batasi ke 1 tanggapan".

Di tab **Tanggapan**: klik ikon Sheets → buat spreadsheet baru; klik ⋮ → **Dapatkan notifikasi email untuk tanggapan baru**.

### 2. Ambil alamat form dan entry ID

1. Di editor form, klik ⋮ → **Dapatkan link yang sudah diisi otomatis**.
2. Isi semua kolom dengan `a`, `b`, `c`, `d`, `e`, klik **Dapatkan link**, salin.
3. Link-nya kira-kira: `https://docs.google.com/forms/d/e/1FAIpQL.../viewform?usp=pp_url&entry.111=a&entry.222=b&entry.333=c&entry.444=d&entry.555=e`
4. Di admin → **Papan request**:
   - *Alamat formResponse*: ganti `viewform` jadi `formResponse`, buang semua setelah `?`.
   - *Entry Jenis* = `entry.111` (yang bernilai a), *Untuk* = b, *Catatan* = c, *Nama* = d, *Kontak* = e.

### 3. Siapkan sheet untuk moderasi

Tab tanggapan punya kolom `A Timestamp | B Jenis | C Untuk | D Catatan | E Nama | F Kontak`. Tambahkan:

- **G1** `Tampil`, blok `G2:G1000` → **Sisipkan → Kotak centang**.
- **H1** `Balasan` — balasanmu ikut tampil di sticky note.
- **I1** `Status`, dropdown: `Baru`, `Sudah dihubungi`, `Dikerjakan`, `Selesai`, `Tidak dilanjutkan` (tidak pernah tampil).

Buat tab baru `Papan`, di **A1**:

```
=QUERY('Form Responses 1'!A:I, "select A, E, B, C, D, H where G = true order by A desc", 1)
```

Sesuaikan nama tab kalau `Jawaban Formulir 1`. Kalau setelan bahasa Indonesia membuat rumus error, ganti koma pemisah argumen dengan titik koma. Kolom Kontak dan Status sengaja tidak diambil.

### 4. Publikasikan tab Papan saja

**File → Bagikan → Publikasikan ke web** → pilih tab **Papan**, format **.csv** → **Publikasikan** → tempel link-nya ke admin → *Link CSV tab "Papan"*.

Google memperbarui CSV yang dipublikasikan dengan jeda beberapa menit. Pengunjung yang baru mengirim melihat catatannya sendiri dengan label "Menunggu dicek" (hanya di browser mereka).

## Setiap merilis versi baru

1. Hitung SHA-256 file final: `Get-FileHash .\Gantiin-1.0.0.zip -Algorithm SHA256` (dari file yang **persis sama** dengan yang di-upload).
2. Scan file yang sama di virustotal.com, salin URL hasilnya.
3. Di admin → Produk → isi *Versi*, *Nama file*, *SHA-256*, *Link hasil VirusTotal*, dan perbarui *Link download*. Simpan.

File aplikasi sebaiknya di-host di GitHub Releases atau Google Drive (unggahan di admin khusus gambar, maks 2 MB).

## QRIS

Potong gambar QRIS sampai kotak QR-nya saja, lalu unggah dari admin → Donasi. Gambar ini bisa dilihat siapa pun; jangan pakai gambar yang memuat nomor rekening atau data pribadi lain.

## Halaman Tentang: apa yang sebaiknya ditampilkan

Cukup yang membuat pengunjung percaya dan tahu cara menghubungi, tanpa membuka data pribadi:

- **Tampilkan:** nama panggilan (boleh nama samaran), satu kalimat peran, 2 paragraf cerita kenapa Buatin Dong dibuat, keahlian, tombol WhatsApp, dan perkiraan waktu balas.
- **Tidak perlu:** nama lengkap, alamat, nama kantor, tanggal lahir, atau foto wajah kalau tidak nyaman (huruf awal di sticky note sudah cukup).
- **Saran:** pakai nomor WhatsApp Business atau nomor terpisah dari nomor pribadi, karena nomor di situs publik bisa dilihat dan disimpan siapa pun.

## Halaman produk

- `/produk/` menampilkan katalog semua produk yang tampil.
- `/produk/<id>/` menampilkan detail satu produk, mis. `/produk/gantiin/`. ID diatur di admin (kosong = dibuat dari nama). Mengganti ID berarti alamat lamanya tidak berlaku lagi.
- Di beranda, judul produk dan tautan "Selengkapnya" mengarah ke halaman ini.

Isinya diatur di admin → **Produk & harga** → buka produknya → bagian **Halaman detail produk** dan **Demo**. Bagian yang kosong tidak ditampilkan:

| Isian | Tampil sebagai |
|---|---|
| Penjelasan lengkap | Paragraf "Tentang …" |
| Fitur, Cocok untuk, Kebutuhan sistem | Daftar centang dan kotak info (satu per baris) |
| Link demo + **Tampilkan demo langsung** | Aplikasi web dimuat di bingkai browser di halamannya, dengan tombol "Buka di tab baru". Tanpa centang: tombol "Buka demo". |
| Info demo | Kotak berisi akun demo / petunjuk. Jangan isi akun asli. |
| Link video | Link YouTube tampil sebagai video (youtube-nocookie); link lain jadi tautan |
| Galeri | Tangkapan layar; gambar pertama juga dipakai sebagai peraga kalau peraga bertipe gambar dan masih kosong |
| FAQ | Pertanyaan yang bisa dibuka-tutup |
| Catatan rilis | Riwayat perubahan per versi |

Tombol **Pratinjau halaman produk** di admin membuka halaman produk dengan isi editor saat ini tanpa menyimpan.

Catatan untuk demo tersemat: sebagian aplikasi web mengirim header `X-Frame-Options` atau `frame-ancestors` yang menolak ditampilkan di bingkai. Untuk aplikasi milikmu sendiri, izinkan domain situs ini di `frame-ancestors`; kalau tidak bisa, matikan centang dan pakai tombol "Buka demo".
