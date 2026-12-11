/* Halaman admin (tidak ditautkan dari mana pun).
   Form dibangun dari SKEMA di bawah: tambah field baru cukup di sana
   dan di DEFAULT_CONFIG (public/default-config.mjs). */
import { DEFAULT_CONFIG, TEMPLATE_ITEM, rapikanConfig, formatRupiah, urlAman } from "../default-config.mjs";

const KUNCI_TOKEN = "buatindong-admin-token";
const akar = document.getElementById("akar");

/* ---------- util ---------- */
function el(tag, attr = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== "string") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const a of anak.flat()) if (a !== null && a !== undefined && a !== false) e.append(a);
  return e;
}
const ambil = (o, jalur) => jalur.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
function pasang(o, jalur, nilai) {
  const k = jalur.split(".");
  const akhir = k.pop();
  k.reduce((x, kk) => x[kk], o)[akhir] = nilai;
}
const salinDalam = (o) => JSON.parse(JSON.stringify(o));

let toastTimer;
function toast(pesan, gagal = false) {
  document.querySelector(".toast")?.remove();
  const t = el("div", { class: "toast" + (gagal ? " gagal" : ""), role: "status", text: pesan });
  document.body.append(t);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.remove(), gagal ? 6000 : 3000);
}

/* ---------- sesi ---------- */
function tokenSaatIni() {
  try {
    const t = JSON.parse(sessionStorage.getItem(KUNCI_TOKEN));
    return t && t.kedaluwarsa > Date.now() ? t.token : null;
  } catch { return null; }
}

async function api(jalur, opsi = {}) {
  const token = tokenSaatIni();
  const r = await fetch("/api/" + jalur, {
    ...opsi,
    headers: { ...(opsi.headers || {}), ...(token ? { authorization: "Bearer " + token } : {}) }
  });
  let data = null;
  try { data = await r.json(); } catch {}
  if (r.status === 401 && jalur !== "masuk") {
    sessionStorage.removeItem(KUNCI_TOKEN);
    tampilMasuk("Sesi habis. Masuk lagi untuk melanjutkan — perubahan yang belum disimpan masih ada di editor.");
    throw new Error("sesi");
  }
  if (!r.ok) throw new Error((data && data.error) || "Gagal (" + r.status + ")");
  return data;
}

/* ---------- skema form ---------- */
const OPSI_PERAGA = [
  ["rename", "Daftar ganti nama file (lama → baru)"],
  ["excel", "Tabel Excel dibandingkan"],
  ["buku", "Sampul ebook"],
  ["gambar", "Gambar / screenshot"],
  ["tidak", "Tanpa peraga"]
];

const SKEMA = [
  {
    id: "produk", judul: "Produk & harga",
    bantuan: "Urutan di sini = urutan di halaman. Harga 0 berarti gratis. Untuk produk berbayar, tombol beli memakai Microsoft Store, lalu link pembelian, lalu WhatsApp (dari tab Kontak & pemesanan).",
    isi: [{
      tipe: "daftar", jalur: "produk", template: "produk", namaItem: "produk",
      judulItem: (p) => p.nama || "(tanpa nama)",
      lencana: (p) => [
        p.harga > 0 ? ["harga", formatRupiah(p.harga)] : ["gratis", "Gratis"],
        !p.tampil && ["sembunyi", "Disembunyikan"]
      ],
      isi: [
        { tipe: "cek", jalur: "tampil", label: "Tampilkan di halaman" },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "teks", jalur: "nama", label: "Nama produk", segarkanJudul: true },
          { tipe: "teks", jalur: "id", label: "ID (untuk link #produk-…)", bantuan: "Huruf kecil dan tanda hubung. Dikosongkan = dibuat dari nama." }
        ]},
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "teks", jalur: "jenis", label: "Jenis", bantuan: "mis. Aplikasi desktop, Ebook, Template Excel", daftarSaran: ["Aplikasi desktop", "Aplikasi Android", "Ebook", "Template Excel", "Kursus"] },
          { tipe: "teks", jalur: "label", label: "Label tambahan", bantuan: "Pisahkan dengan koma, mis. Offline, Windows" }
        ]},
        { tipe: "area", jalur: "deskripsi", label: "Deskripsi" },

        { tipe: "subjudul", label: "Harga" },
        { tipe: "baris", kelas: "tiga", isi: [
          { tipe: "harga", jalur: "harga", label: "Harga jual", bantuan: "0 = gratis", segarkanJudul: true },
          { tipe: "harga", jalur: "hargaCoret", label: "Harga coret (opsional)", bantuan: "Harga sebelum diskon. Tampil dicoret kalau lebih besar dari harga jual." },
          { tipe: "teks", jalur: "catatanHarga", label: "Catatan harga", bantuan: "mis. sekali bayar, lisensi 1 PC" }
        ]},
        { tipe: "pratinjauHarga" },

        { tipe: "subjudul", label: "Tombol & link" },
        { tipe: "teks", jalur: "teksTombol", label: "Teks tombol utama (opsional)", bantuan: "Kosong = otomatis: \"Download …\" atau \"Beli Rp …\"" },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "url", jalur: "link", label: "Link download", bantuan: "Untuk produk berbayar: link versi gratis/trial (opsional)." },
          { tipe: "url", jalur: "linkBeli", label: "Link pembelian", bantuan: "mis. Lynk.id, Mayar, Tokopedia. Kosong = lewat WhatsApp." }
        ]},
        { tipe: "url", jalur: "store", label: "Link Microsoft Store", bantuan: "Kalau diisi, jadi tombol utama." },

        { tipe: "subjudul", label: "Halaman detail produk" },
        { tipe: "tautanHalaman" },
        { tipe: "area", jalur: "detail", label: "Penjelasan lengkap", bantuan: "Tampil di halaman produk. Pisahkan paragraf dengan satu baris kosong." },
        { tipe: "area", jalur: "fitur", label: "Yang bisa dilakukan (fitur)", bantuan: "Satu fitur per baris. Tampil sebagai daftar centang." },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "area", jalur: "cocokUntuk", label: "Cocok untuk", bantuan: "Satu per baris" },
          { tipe: "area", jalur: "kebutuhan", label: "Kebutuhan sistem", bantuan: "Satu per baris, mis. Windows 10/11, Browser Chrome terbaru" }
        ]},
        { tipe: "url", jalur: "video", label: "Link video (opsional)", bantuan: "Link YouTube langsung tampil sebagai video di halaman. Link lain jadi tautan." },
        { tipe: "daftar", jalur: "galeri", template: "produk.galeri", namaItem: "gambar", kecil: true,
          judulItem: (g) => g.keterangan || g.gambar || "(gambar baru)",
          isi: [
            { tipe: "gambar", jalur: "gambar", label: "Gambar / screenshot", bantuan: "Maks 2 MB", segarkanJudul: true },
            { tipe: "teks", jalur: "keterangan", label: "Keterangan", segarkanJudul: true }
          ]},
        { tipe: "daftar", jalur: "faq", template: "produk.faq", namaItem: "pertanyaan", kecil: true,
          judulItem: (f) => f.tanya || "(pertanyaan baru)",
          isi: [
            { tipe: "teks", jalur: "tanya", label: "Pertanyaan", segarkanJudul: true },
            { tipe: "area", jalur: "jawab", label: "Jawaban" }
          ]},

        { tipe: "subjudul", label: "Demo" },
        { tipe: "url", jalur: "linkDemo", label: "Link demo", bantuan: "Untuk aplikasi web: alamat aplikasinya. Bisa juga link video demo." },
        { tipe: "cek", jalur: "sematkanDemo", label: "Tampilkan demo langsung di halaman produk (untuk aplikasi web)", bantuan: "Aplikasinya dimuat di bingkai browser di halaman produk. Sebagian situs menolak ditampilkan di bingkai; tombol \"Buka di tab baru\" selalu tersedia." },
        { tipe: "area", jalur: "infoDemo", label: "Info demo (opsional)", bantuan: "mis. akun demo:\nemail: demo@contoh.com\nsandi: demo123\nJangan isi akun asli." },

        { tipe: "subjudul", label: "Rilis (bagian Keamanan)" },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "teks", jalur: "versi", label: "Versi", bantuan: "mis. 1.2.0" },
          { tipe: "teks", jalur: "berkas", label: "Nama file", bantuan: "mis. Gantiin-1.2.0.zip" }
        ]},
        { tipe: "teks", jalur: "sha256", label: "SHA-256", bantuan: "PowerShell: Get-FileHash .\\NamaFile.zip -Algorithm SHA256" },
        { tipe: "url", jalur: "virustotal", label: "Link hasil VirusTotal" },
        { tipe: "area", jalur: "catatanRilis", label: "Catatan rilis (opsional)", bantuan: "Perubahan tiap versi, mis.\n1.2.0 — tambah format faktur baru\n1.1.0 — perbaikan nama file panjang" },

        { tipe: "subjudul", label: "Peraga (gambar di samping produk)" },
        { tipe: "pilih", jalur: "peraga.tipe", label: "Jenis peraga", opsi: OPSI_PERAGA, gambarUlang: true },
        { tipe: "daftar", jalur: "peraga.baris", template: "produk.peraga.baris", namaItem: "baris", kecil: true,
          jika: (p) => p.peraga.tipe === "rename",
          judulItem: (b) => (b.lama || "…") + " → " + (b.baru || "…"),
          isi: [{ tipe: "baris", kelas: "dua", isi: [
            { tipe: "teks", jalur: "lama", label: "Nama lama", segarkanJudul: true },
            { tipe: "teks", jalur: "baru", label: "Nama baru", segarkanJudul: true }
          ]}]
        },
        { tipe: "teks", jalur: "peraga.judul", label: "Judul di sampul", jika: (p) => p.peraga.tipe === "buku" },
        { tipe: "area", jalur: "peraga.kode", label: "Potongan kode di sampul", jika: (p) => p.peraga.tipe === "buku", mono: true },
        { tipe: "teks", jalur: "peraga.sub", label: "Teks kecil di sampul", jika: (p) => p.peraga.tipe === "buku" },
        { tipe: "gambar", jalur: "peraga.gambar", label: "Gambar", bantuan: "Rasio 4:3 paling pas. Maks 2 MB.", jika: (p) => p.peraga.tipe === "gambar" }
      ]
    }]
  },
  {
    id: "umum", judul: "Tampilan umum",
    isi: [
      { tipe: "kartu", label: "Identitas situs", isi: [
        { tipe: "teks", jalur: "situs.nama", label: "Nama situs" },
        { tipe: "teks", jalur: "situs.judulHalaman", label: "Judul tab browser / Google" },
        { tipe: "area", jalur: "situs.deskripsi", label: "Deskripsi untuk Google & media sosial" },
        { tipe: "teks", jalur: "situs.alamatResmi", label: "Alamat resmi download", bantuan: "Tampil di bagian Keamanan. Kosong = alamat situs saat ini." },
        { tipe: "teks", jalur: "situs.footer", label: "Teks tautan di footer" }
      ]},
      { tipe: "kartu", label: "Pengumuman di paling atas", isi: [
        { tipe: "cek", jalur: "pengumuman.tampil", label: "Tampilkan pengumuman" },
        { tipe: "teks", jalur: "pengumuman.teks", label: "Teks", bantuan: "mis. Diskon 30% semua aplikasi sampai 31 Desember" },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "url", jalur: "pengumuman.link", label: "Link (opsional)", bantuan: "Bisa ke bagian halaman, mis. #harga" },
          { tipe: "teks", jalur: "pengumuman.teksLink", label: "Teks link" }
        ]}
      ]},
      { tipe: "kartu", label: "Bagian pembuka (hero)", isi: [
        { tipe: "teks", jalur: "hero.judul", label: "Judul besar" },
        { tipe: "area", jalur: "hero.teks", label: "Teks pembuka" },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "teks", jalur: "hero.tombolUtama", label: "Tombol utama" },
          { tipe: "teks", jalur: "hero.tombolKedua", label: "Tombol kedua", bantuan: "Kosong = disembunyikan" }
        ]},
        { tipe: "area", jalur: "hero.catatan", label: "Tulisan di sticky note", bantuan: "Kosong = sticky note disembunyikan" },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "teks", jalur: "hero.stempel", label: "Tulisan stempel" },
          { tipe: "teks", jalur: "hero.jadinya", label: "\"jadinya:\" (nama produk)" }
        ]}
      ]},
      { tipe: "kartu", label: "Judul bagian produk", isi: [
        { tipe: "teks", jalur: "bagianProduk.judul", label: "Judul" },
        { tipe: "area", jalur: "bagianProduk.pengantar", label: "Pengantar" }
      ]}
    ]
  },
  {
    id: "bagian", judul: "Bagian halaman",
    isi: [
      { tipe: "kartu", label: "Daftar harga (ringkasan semua produk)", isi: [
        { tipe: "cek", jalur: "daftarHarga.tampil", label: "Tampilkan bagian daftar harga" },
        { tipe: "teks", jalur: "daftarHarga.judul", label: "Judul" },
        { tipe: "area", jalur: "daftarHarga.pengantar", label: "Pengantar" }
      ]},
      { tipe: "kartu", label: "Kenapa kami", isi: [
        { tipe: "cek", jalur: "alasan.tampil", label: "Tampilkan" },
        { tipe: "teks", jalur: "alasan.judul", label: "Judul" },
        { tipe: "teks", jalur: "alasan.pengantar", label: "Pengantar" },
        { tipe: "daftar", jalur: "alasan.daftar", template: "alasan.daftar", namaItem: "poin", kecil: true,
          judulItem: (a) => a.judul || "(poin baru)",
          isi: [
            { tipe: "teks", jalur: "judul", label: "Judul", segarkanJudul: true },
            { tipe: "area", jalur: "teks", label: "Teks" }
          ]}
      ]},
      { tipe: "kartu", label: "Keamanan file", isi: [
        { tipe: "cek", jalur: "keamanan.tampil", label: "Tampilkan bagian \"Cara memastikan file aman\"", bantuan: "Isi hash & VirusTotal per produk di tab Produk & harga." }
      ]},
      { tipe: "kartu", label: "Jasa", isi: [
        { tipe: "cek", jalur: "jasa.tampil", label: "Tampilkan" },
        { tipe: "teks", jalur: "jasa.judul", label: "Judul" },
        { tipe: "area", jalur: "jasa.pengantar", label: "Pengantar" },
        { tipe: "daftar", jalur: "jasa.daftar", template: "jasa.daftar", namaItem: "jasa", kecil: true,
          judulItem: (j) => (j.judul || "(jasa baru)") + (j.harga ? " · " + j.harga : ""),
          isi: [
            { tipe: "baris", kelas: "dua", isi: [
              { tipe: "teks", jalur: "judul", label: "Nama jasa", segarkanJudul: true },
              { tipe: "teks", jalur: "harga", label: "Harga (teks bebas)", bantuan: "mis. mulai Rp 500 rb", segarkanJudul: true }
            ]},
            { tipe: "teks", jalur: "teks", label: "Keterangan" }
          ]}
      ]}
    ]
  },
  {
    id: "kontak", judul: "WhatsApp & pemesanan",
    isi: [{ tipe: "kartu", label: "Pemesanan lewat WhatsApp", isi: [
      { tipe: "whatsapp", jalur: "kontak.whatsapp", label: "Nomor WhatsApp", bantuan: "Boleh ditulis 0812…, 62812…, atau +62 812…. Satu nomor ini dipakai di halaman Tentang, bagian Jasa, dan tombol beli produk berbayar yang tidak punya link pembelian." },
      { tipe: "area", jalur: "kontak.templatePesan", label: "Pesan otomatis", bantuan: "{produk} dan {harga} diganti otomatis." },
      { tipe: "teks", jalur: "kontak.email", label: "Email (catatan internal, belum ditampilkan)" }
    ]}]
  },
  {
    id: "papan", judul: "Papan request",
    bantuan: "Cara mendapatkan alamat Google Form, entry ID, dan link CSV ada di README.",
    isi: [
      { tipe: "kartu", label: "Tampilan", isi: [
        { tipe: "cek", jalur: "papan.tampil", label: "Tampilkan papan request" }
      ]},
      { tipe: "kartu", label: "Google Form (tujuan kiriman)", isi: [
        { tipe: "url", jalur: "papan.formAction", label: "Alamat formResponse", bantuan: "https://docs.google.com/forms/d/e/…/formResponse" },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "teks", jalur: "papan.fields.jenis", label: "Entry Jenis", bantuan: "entry.111…" },
          { tipe: "teks", jalur: "papan.fields.produk", label: "Entry Untuk" }
        ]},
        { tipe: "baris", kelas: "tiga", isi: [
          { tipe: "teks", jalur: "papan.fields.pesan", label: "Entry Catatan" },
          { tipe: "teks", jalur: "papan.fields.nama", label: "Entry Nama" },
          { tipe: "teks", jalur: "papan.fields.kontak", label: "Entry Kontak" }
        ]}
      ]},
      { tipe: "kartu", label: "Sumber catatan yang tampil", isi: [
        { tipe: "url", jalur: "papan.csv", label: "Link CSV tab \"Papan\" yang dipublikasikan" }
      ]}
    ]
  },
  {
    id: "donasi", judul: "Donasi",
    isi: [{ tipe: "kartu", label: "Trakteer & QRIS", isi: [
      { tipe: "url", jalur: "donasi.trakteer", label: "Link Trakteer", bantuan: "Kosongkan Trakteer dan QRIS = semua ajakan donasi disembunyikan." },
      { tipe: "gambar", jalur: "donasi.qrisGambar", label: "Gambar QRIS", bantuan: "Potong sampai kotak QR-nya saja. Jangan pakai gambar yang memuat nomor rekening." },
      { tipe: "teks", jalur: "donasi.judul", label: "Judul bagian" },
      { tipe: "area", jalur: "donasi.teks", label: "Teks bagian" },
      { tipe: "cek", jalur: "donasi.ajakSetelahDownload", label: "Tampilkan ajakan traktir setelah klik download (sekali per kunjungan)" }
    ]}]
  },
  {
    id: "testimoni", judul: "Testimoni",
    bantuan: "Isi hanya dengan testimoni asli yang sudah diizinkan orangnya. Kosong = bagian testimoni tidak tampil.",
    isi: [{ tipe: "daftar", jalur: "testimoni", template: "testimoni", namaItem: "testimoni",
      judulItem: (t) => (t.nama || "Anonim") + (t.teks ? ": " + t.teks : ""),
      isi: [
        { tipe: "area", jalur: "teks", label: "Isi testimoni", segarkanJudul: true },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "teks", jalur: "nama", label: "Nama", segarkanJudul: true },
          { tipe: "teks", jalur: "peran", label: "Pekerjaan (opsional)" }
        ]}
      ]
    }]
  },
  {
    id: "tentang", judul: "Tentang",
    bantuan: "Halaman /tentang/. Cukup info secukupnya: tidak perlu nama lengkap, alamat, atau tempat kerja.",
    isi: [
      { tipe: "kartu", label: "Tampilan", isi: [
        { tipe: "cek", jalur: "tentang.tampil", label: "Tampilkan halaman Tentang (dan tautannya di menu & footer)" }
      ]},
      { tipe: "kartu", label: "Profil singkat", isi: [
        { tipe: "teks", jalur: "tentang.sapaan", label: "Judul" },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "teks", jalur: "tentang.panggilan", label: "Nama panggilan (opsional)", bantuan: "Tampil di bawah foto. Boleh nama samaran." },
          { tipe: "gambar", jalur: "tentang.foto", label: "Foto (opsional)", bantuan: "Kosong = huruf awal di sticky note. Boleh logo atau ilustrasi." }
        ]},
        { tipe: "area", jalur: "tentang.peran", label: "Satu kalimat tentang kamu" },
        { tipe: "area", jalur: "tentang.cerita", label: "Cerita singkat", bantuan: "Pisahkan paragraf dengan satu baris kosong. Dua paragraf pendek sudah cukup." },
        { tipe: "teks", jalur: "tentang.keahlian", label: "Yang biasa dikerjakan", bantuan: "Pisahkan dengan koma." }
      ]},
      { tipe: "kartu", label: "Kontak", isi: [
        { tipe: "whatsapp", jalur: "kontak.whatsapp", label: "Nomor WhatsApp", bantuan: "Nomor yang sama dengan tab WhatsApp & pemesanan; mengubah di sini ikut mengubah di sana. Saran: pakai nomor WhatsApp Business atau nomor terpisah dari nomor pribadi." },
        { tipe: "baris", kelas: "dua", isi: [
          { tipe: "teks", jalur: "tentang.teksWhatsapp", label: "Teks tombol WhatsApp" },
          { tipe: "teks", jalur: "tentang.catatanBalas", label: "Catatan waktu balas", bantuan: "Kosong = tidak ditampilkan" }
        ]},
        { tipe: "area", jalur: "tentang.pesanWhatsapp", label: "Pesan otomatis saat tombol diklik" },
        { tipe: "daftar", jalur: "tentang.tautan", template: "tentang.tautan", namaItem: "tautan", kecil: true,
          judulItem: (t) => t.label || "(tautan baru)",
          isi: [{ tipe: "baris", kelas: "dua", isi: [
            { tipe: "teks", jalur: "label", label: "Teks", bantuan: "mis. Email, GitHub, LinkedIn", segarkanJudul: true },
            { tipe: "url", jalur: "url", label: "Link", bantuan: "https://… atau mailto:nama@email.com" }
          ]}]
        }
      ]}
    ]
  },
  { id: "cadangan", judul: "Cadangan", khusus: "cadangan" }
];

/* ---------- state ---------- */
let data = null;         // pengaturan yang sedang diedit
let tersimpan = "";      // JSON terakhir yang tersimpan di server
let tabAktif = "produk";

const kotor = () => JSON.stringify(data) !== tersimpan;
function perbaruiStatus() {
  const s = document.getElementById("status-simpan");
  if (!s) return;
  if (kotor()) { s.textContent = "● Ada perubahan belum disimpan"; s.className = "status kotor"; }
  else { s.textContent = data._diperbarui ? "Tersimpan " + new Date(data._diperbarui).toLocaleString("id-ID") : "Tersimpan"; s.className = "status"; }
}
window.addEventListener("beforeunload", (e) => { if (data && kotor()) { e.preventDefault(); e.returnValue = ""; } });

/* ---------- pembangun field ---------- */
let nomorId = 0;
const idBaru = () => "f" + ++nomorId;

function bangunField(f, obj, konteks) {
  if (f.jika && !f.jika(obj)) return null;
  const ubah = (nilai) => {
    pasang(obj, f.jalur, nilai);
    perbaruiStatus();
    if (f.segarkanJudul) konteks.segarkanJudul?.();
    if (f.gambarUlang) konteks.gambarUlang?.();
  };
  const id = idBaru();
  const bantuan = f.bantuan ? el("span", { class: "bantuan", id: id + "-b", text: f.bantuan }) : null;
  const desc = f.bantuan ? id + "-b" : undefined;

  switch (f.tipe) {
    case "subjudul": return el("div", { class: "subjudul", text: f.label });
    case "baris": return el("div", { class: f.kelas || "dua" }, f.isi.map((x) => bangunField(x, obj, konteks)));
    case "kartu": return el("section", { class: "kartu" }, el("h3", { text: f.label }), f.isi.map((x) => bangunField(x, obj, konteks)));
    case "daftar": return bangunDaftar(f, obj);
    case "tautanHalaman": {
      // tautan ke halaman produk: versi tayang dan pratinjau isi editor
      return el("div", { class: "alat-item", style: "justify-content:flex-start;margin:0 0 14px" },
        el("button", { type: "button", class: "tombol kecil", text: "Pratinjau halaman produk ↗", onclick: () => {
          localStorage.setItem("buatindong-pratinjau", JSON.stringify(data));
          const id = rapikanConfig(data).produk[ambil(data, "produk").indexOf(obj)]?.id || obj.id;
          window.open("/produk/" + encodeURIComponent(id) + "/?pratinjau", "_blank", "noopener");
        }}),
        el("span", { class: "bantuan", style: "align-self:center", text: "Alamat setelah disimpan: /produk/" + (obj.id || "…") + "/" }));
    }
    case "pratinjauHarga": {
      const p = el("p", { class: "bantuan" });
      const isi = () => {
        p.textContent = obj.harga > 0
          ? "Tampil sebagai: " + formatRupiah(obj.harga) +
            (obj.hargaCoret > obj.harga ? " (coret " + formatRupiah(obj.hargaCoret) + ", hemat " + Math.round((1 - obj.harga / obj.hargaCoret) * 100) + "%)" : "")
          : "Tampil sebagai: Gratis";
      };
      isi();
      konteks.pratinjauHarga = isi;
      return p;
    }
    case "cek": {
      const i = el("input", { type: "checkbox", id, checked: !!ambil(obj, f.jalur), "aria-describedby": desc,
        onchange: (e) => { ubah(e.target.checked); konteks.segarkanJudul?.(); } });
      return el("div", { class: "field cek" }, el("label", { for: id }, i, f.label), bantuan);
    }
    case "pilih": {
      const s = el("select", { id, onchange: (e) => ubah(e.target.value) },
        f.opsi.map(([v, t]) => el("option", { value: v, text: t, selected: ambil(obj, f.jalur) === v })));
      return el("div", { class: "field" }, el("label", { for: id, text: f.label }), s, bantuan);
    }
    case "whatsapp": {
      const i = el("input", { type: "tel", id, inputmode: "tel", value: ambil(obj, f.jalur) || "",
        placeholder: "mis. 0812 3456 7890", autocomplete: "off", "aria-describedby": id + "-st" });
      const status = el("p", { class: "status-wa", id: id + "-st", role: "status" });
      const segar = () => {
        let n = i.value.replace(/\D/g, "");
        if (n.startsWith("0")) n = "62" + n.slice(1);
        status.textContent = "";
        if (!n) {
          status.className = "status-wa kosong";
          status.append("Belum diisi: tombol WhatsApp tidak tampil di halaman Tentang, bagian Jasa, dan tombol beli produk berbayar.");
        } else if (n.length < 10 || n.length > 15) {
          status.className = "status-wa kosong";
          status.append("Nomor tampaknya belum lengkap (" + n + ").");
        } else {
          status.className = "status-wa aktif";
          status.append("Tombol WhatsApp aktif → wa.me/" + n + " ",
            el("a", { href: "https://wa.me/" + n, target: "_blank", rel: "noopener", text: "Coba buka" }));
        }
      };
      i.addEventListener("input", () => { ubah(i.value.trim()); segar(); });
      segar();
      return el("div", { class: "field" }, el("label", { for: id, text: f.label }), i, status, bantuan);
    }
    case "harga": {
      const i = el("input", { type: "text", id, inputmode: "numeric", "aria-describedby": desc,
        value: ambil(obj, f.jalur) ? new Intl.NumberFormat("id-ID").format(ambil(obj, f.jalur)) : "0" });
      i.addEventListener("input", () => {
        const n = Number(i.value.replace(/\D/g, "")) || 0;
        ubah(n);
        konteks.pratinjauHarga?.();
      });
      i.addEventListener("blur", () => { i.value = new Intl.NumberFormat("id-ID").format(ambil(obj, f.jalur) || 0); });
      return el("div", { class: "field" }, el("label", { for: id, text: f.label }),
        el("div", { class: "harga-wadah" }, el("span", { text: "Rp" }), i), bantuan);
    }
    case "gambar": {
      const pratinjau = el("img", { alt: "", hidden: !ambil(obj, f.jalur) });
      const i = el("input", { type: "text", id, value: ambil(obj, f.jalur) || "", placeholder: "/api/berkas/… atau https://…", "aria-describedby": desc });
      const segar = () => { const u = urlAman(i.value); pratinjau.hidden = !u; if (u) pratinjau.src = u; };
      segar();
      i.addEventListener("input", () => { ubah(i.value.trim()); segar(); });
      const file = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/gif", hidden: true });
      const tombol = el("button", { type: "button", class: "tombol kecil", text: "Unggah…", onclick: () => file.click() });
      file.addEventListener("change", async () => {
        const f0 = file.files[0];
        if (!f0) return;
        if (f0.size > 2 * 1024 * 1024) { toast("Gambar lebih dari 2 MB. Perkecil dulu.", true); return; }
        tombol.disabled = true; tombol.textContent = "Mengunggah…";
        try {
          const r = await api("unggah", { method: "POST", body: f0, headers: { "content-type": f0.type, "x-nama-berkas": f0.name } });
          i.value = r.url; ubah(r.url); segar();
          toast("Gambar terunggah. Jangan lupa Simpan.");
        } catch (e) { if (e.message !== "sesi") toast(e.message, true); }
        finally { tombol.disabled = false; tombol.textContent = "Unggah…"; file.value = ""; }
      });
      return el("div", { class: "field" }, el("label", { for: id, text: f.label }),
        el("div", { class: "gambar-wadah" }, pratinjau, i, tombol, file), bantuan);
    }
    default: {
      const nilai = ambil(obj, f.jalur) ?? "";
      const atribut = { id, value: nilai, "aria-describedby": desc, spellcheck: f.tipe === "area" ? "true" : "false" };
      let i;
      if (f.tipe === "area") {
        i = el("textarea", atribut);
        i.value = nilai;
        if (f.mono) i.style.fontFamily = "ui-monospace,Menlo,Consolas,monospace";
      } else {
        i = el("input", { ...atribut, type: f.tipe === "url" ? "url" : "text" });
        if (f.daftarSaran) i.setAttribute("list", id + "-s");
      }
      i.addEventListener("input", () => ubah(i.value));
      if (f.tipe === "url") {
        i.addEventListener("blur", () => {
          if (i.value && !urlAman(i.value)) toast("Link \"" + i.value + "\" tidak diizinkan dan akan dikosongkan saat disimpan.", true);
        });
      }
      const dl = f.daftarSaran ? el("datalist", { id: id + "-s" }, f.daftarSaran.map((s) => el("option", { value: s }))) : null;
      return el("div", { class: "field" }, el("label", { for: id, text: f.label }), i, dl, bantuan);
    }
  }
}

function bangunDaftar(f, induk) {
  const wadah = el("div");
  const daftar = el("div", { class: "daftar" + (f.kecil ? " kecil" : "") });
  const terbuka = new WeakSet();

  function gambar() {
    const arr = ambil(induk, f.jalur);
    daftar.textContent = "";
    arr.forEach((item, i) => daftar.append(gambarItem(arr, item, i)));
  }

  function gambarItem(arr, item, i) {
    const det = el("details", { open: terbuka.has(item) });
    det.addEventListener("toggle", () => { if (det.open) terbuka.add(item); else terbuka.delete(item); });
    const judul = el("span", { class: "judul-item" });
    const lencana = el("span", { style: "display:flex;gap:6px" });
    const segarkanJudul = () => {
      judul.textContent = f.judulItem(item);
      lencana.textContent = "";
      (f.lencana ? f.lencana(item) : []).filter(Boolean).forEach(([k, t]) => lencana.append(el("span", { class: "lencana " + k, text: t })));
    };
    segarkanJudul();
    det.append(el("summary", {}, el("span", { class: "info", text: "#" + (i + 1) }), judul, lencana));

    const isi = el("div", { class: "isi-item" });
    const konteks = { segarkanJudul };
    const gambarIsi = () => {
      isi.textContent = "";
      konteks.gambarUlang = gambarIsi;
      f.isi.forEach((x) => { const n = bangunField(x, item, konteks); if (n) isi.append(n); });
      const geser = (arah) => {
        const j = i + arah;
        if (j < 0 || j >= arr.length) return;
        [arr[i], arr[j]] = [arr[j], arr[i]];
        perbaruiStatus(); gambar();
      };
      isi.append(el("div", { class: "alat-item" },
        el("button", { type: "button", class: "tombol kecil", text: "↑ Naik", disabled: i === 0, onclick: () => geser(-1) }),
        el("button", { type: "button", class: "tombol kecil", text: "↓ Turun", disabled: i === arr.length - 1, onclick: () => geser(1) }),
        el("button", { type: "button", class: "tombol kecil", text: "Duplikat", onclick: () => {
          const salinan = salinDalam(item);
          if ("id" in salinan) salinan.id = "";
          if ("nama" in salinan) salinan.nama += " (salinan)";
          arr.splice(i + 1, 0, salinan);
          terbuka.add(salinan);
          perbaruiStatus(); gambar();
        }}),
        el("button", { type: "button", class: "tombol kecil bahaya", text: "Hapus", onclick: () => {
          if (!confirm("Hapus " + f.namaItem + " \"" + f.judulItem(item) + "\"?")) return;
          arr.splice(i, 1);
          perbaruiStatus(); gambar();
        }})));
    };
    gambarIsi();
    det.append(isi);
    return det;
  }

  gambar();
  wadah.append(daftar, el("button", { type: "button", class: "tombol tambah" + (f.kecil ? " kecil" : ""), text: "+ Tambah " + f.namaItem, onclick: () => {
    const baru = salinDalam(TEMPLATE_ITEM[f.template]);
    ambil(induk, f.jalur).push(baru);
    terbuka.add(baru);
    perbaruiStatus(); gambar();
    daftar.lastElementChild?.querySelector("input,textarea")?.focus();
  }}));
  return wadah;
}

/* ---------- tab cadangan ---------- */
function bangunCadangan() {
  const tabel = el("table", { class: "tabel-riwayat" }, el("tr", {}, el("td", { text: "Memuat…" })));
  api("riwayat").then((daftar) => {
    tabel.textContent = "";
    if (!daftar.length) tabel.append(el("tr", {}, el("td", { text: "Belum ada cadangan. Cadangan dibuat otomatis setiap kali menyimpan." })));
    daftar.forEach((r) => tabel.append(el("tr", {},
      el("td", { text: new Date(r.waktu).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) }),
      el("td", {}, el("button", { type: "button", class: "tombol kecil", text: "Muat ke editor", onclick: async () => {
        if (kotor() && !confirm("Perubahan yang belum disimpan akan diganti. Lanjut?")) return;
        try { data = await api("riwayat/" + encodeURIComponent(r.kunci)); gambarUlang(); toast("Cadangan dimuat. Tekan Simpan untuk menayangkannya."); }
        catch (e) { if (e.message !== "sesi") toast(e.message, true); }
      }})))));
  }).catch((e) => { if (e.message !== "sesi") { tabel.textContent = ""; tabel.append(el("tr", {}, el("td", { text: e.message }))); } });

  const impor = el("input", { type: "file", accept: "application/json,.json", hidden: true });
  impor.addEventListener("change", async () => {
    const f = impor.files[0];
    if (!f) return;
    try {
      data = rapikanConfig(JSON.parse(await f.text()));
      gambarUlang();
      toast("File dimuat ke editor. Periksa lalu tekan Simpan.");
    } catch { toast("File itu bukan JSON pengaturan yang sah.", true); }
    impor.value = "";
  });

  return [
    el("section", { class: "kartu" }, el("h3", { text: "Riwayat simpan (30 terakhir)" }), tabel),
    el("section", { class: "kartu" }, el("h3", { text: "Ekspor / impor" }),
      el("p", { class: "bantuan", text: "Simpan salinan pengaturan sebagai file JSON di komputermu, atau muat dari file." }),
      el("div", { style: "display:flex;gap:8px;flex-wrap:wrap" },
        el("button", { type: "button", class: "tombol", text: "Unduh JSON", onclick: () => {
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
          const a = el("a", { href: URL.createObjectURL(blob), download: "pengaturan-" + new Date().toISOString().slice(0, 10) + ".json" });
          a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }}),
        el("button", { type: "button", class: "tombol", text: "Muat dari JSON…", onclick: () => impor.click() }),
        impor)),
    el("section", { class: "kartu" }, el("h3", { text: "Kembali ke bawaan" }),
      el("p", { class: "bantuan", text: "Mengisi editor dengan pengaturan awal. Tidak langsung tayang sampai kamu menekan Simpan." }),
      el("button", { type: "button", class: "tombol bahaya", text: "Isi editor dengan bawaan", onclick: () => {
        if (!confirm("Ganti semua isi editor dengan pengaturan bawaan?")) return;
        data = rapikanConfig(DEFAULT_CONFIG); gambarUlang();
      }}))
  ];
}

/* ---------- layar ---------- */
function gambarUlang() {
  const tab = SKEMA.find((t) => t.id === tabAktif) || SKEMA[0];
  document.querySelectorAll(".samping button").forEach((b) => b.setAttribute("aria-current", String(b.dataset.tab === tab.id)));
  const utama = document.getElementById("utama");
  utama.textContent = "";
  utama.append(el("h2", { text: tab.judul }), el("p", { class: "bantuan", text: tab.bantuan || "" }));
  if (tab.khusus === "cadangan") utama.append(...bangunCadangan());
  else tab.isi.forEach((f) => { const n = bangunField(f, data, {}); if (n) utama.append(n); });
  perbaruiStatus();
}

async function simpan() {
  const tombol = document.getElementById("tombol-simpan");
  tombol.disabled = true; tombol.textContent = "Menyimpan…";
  try {
    const r = await api("config", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
    data = r.config;
    tersimpan = JSON.stringify(data);
    gambarUlang();
    toast("Tersimpan dan langsung tayang.");
  } catch (e) {
    if (e.message !== "sesi") toast("Gagal menyimpan: " + e.message, true);
  } finally {
    tombol.disabled = false; tombol.textContent = "Simpan";
  }
}

function tampilEditor() {
  akar.textContent = "";
  akar.append(
    el("header", { class: "atas" },
      el("b", { text: "Dapur " + (data.situs.nama || "") }),
      el("span", { id: "status-simpan", class: "status" }),
      el("button", { type: "button", class: "tombol", text: "Pratinjau", title: "Buka halaman dengan isi editor saat ini, tanpa menyimpan", onclick: () => {
        localStorage.setItem("buatindong-pratinjau", JSON.stringify(data));
        window.open("/?pratinjau", "_blank", "noopener");
      }}),
      el("button", { type: "button", class: "tombol utama", id: "tombol-simpan", text: "Simpan", onclick: simpan }),
      el("button", { type: "button", class: "tombol", text: "Keluar", onclick: () => {
        if (kotor() && !confirm("Ada perubahan yang belum disimpan. Tetap keluar?")) return;
        sessionStorage.removeItem(KUNCI_TOKEN); data = null; tampilMasuk();
      }})),
    el("div", { class: "tata" },
      el("nav", { class: "samping", "aria-label": "Bagian pengaturan" },
        SKEMA.map((t) => el("button", { type: "button", "data-tab": t.id, text: t.judul, onclick: () => { tabAktif = t.id; gambarUlang(); window.scrollTo(0, 0); } })),
        el("a", { href: "/", target: "_blank", text: "Buka situs ↗" })),
      el("main", { class: "utama-isi", id: "utama" })));
  gambarUlang();
}

async function bukaEditor() {
  try {
    await api("cek");
    if (!data) {
      const r = await fetch("/api/config", { cache: "no-store" });
      if (!r.ok) throw new Error("Tidak bisa memuat pengaturan (" + r.status + ")");
      const mentah = await r.json();
      data = rapikanConfig(mentah);
      if (mentah._diperbarui) data._diperbarui = mentah._diperbarui;
      tersimpan = JSON.stringify(data);
    }
    tampilEditor();
  } catch (e) {
    if (e.message !== "sesi") tampilMasuk(e.message);
  }
}

function tampilMasuk(pesan = "") {
  akar.textContent = "";
  const galat = el("p", { class: "galat", role: "alert", text: pesan });
  const sandi = el("input", { type: "password", id: "sandi", autocomplete: "current-password", required: true });
  const tombol = el("button", { class: "tombol utama", type: "submit", text: "Masuk" });
  const form = el("form", {},
    el("h1", { text: "Dapur" }),
    el("p", { text: "Pengaturan produk, harga, dan isi situs." }),
    el("label", { for: "sandi", class: "bantuan", text: "Kata sandi" }), sandi, tombol, galat);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    tombol.disabled = true; galat.textContent = "";
    try {
      const r = await api("masuk", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sandi: sandi.value }) });
      sessionStorage.setItem(KUNCI_TOKEN, JSON.stringify(r));
      await bukaEditor();
    } catch (err) {
      galat.textContent = err.message;
      tombol.disabled = false;
      sandi.select();
    }
  });
  akar.append(el("div", { class: "masuk" }, form));
  sandi.focus();
}

if (tokenSaatIni()) bukaEditor(); else tampilMasuk();
