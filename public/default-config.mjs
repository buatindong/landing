/* =====================================================================
   Pengaturan bawaan situs.
   Isi yang tersimpan lewat halaman admin selalu menimpa nilai di sini.
   File ini dipakai oleh server (netlify/functions/api.mjs) dan sebagai
   cadangan di browser kalau API tidak bisa dihubungi.
   ===================================================================== */
export const DEFAULT_CONFIG = {
  situs: {
    nama: "Buatin Dong",
    judulHalaman: "Buatin Dong — aplikasi kecil untuk kerjaan kantor yang berulang",
    deskripsi: "Aplikasi desktop offline dan ebook dari Buatin Dong: Gantiin untuk rename file bukti potong dan faktur pajak, Excel Compare, dan Ebook SQL Dasar dan Menengah.",
    alamatResmi: "",
    footer: "Ada ide? Tempel di papan request"
  },

  pengumuman: {
    tampil: false,
    teks: "",
    link: "",
    teksLink: "Lihat"
  },

  kontak: {
    whatsapp: "",
    email: "",
    templatePesan: "Halo Buatin Dong, saya mau beli {produk} ({harga})."
  },

  hero: {
    judul: "Kerjaan kantor yang berulang? Buatin dong.",
    teks: "Aplikasi kecil dan ebook untuk urusan kantor sehari-hari: pajak, Excel, dan data. Aplikasinya jalan offline, jadi filemu tetap di komputermu.",
    tombolUtama: "Lihat aplikasinya",
    tombolKedua: "Tulis request",
    catatan: "buatin dong aplikasi buat ganti nama ratusan file bukti potong sekaligus…",
    stempel: "Sudah dibuatin",
    jadinya: "Gantiin"
  },

  bagianProduk: {
    judul: "Yang sudah dibuatin",
    pengantar: "Masing-masing lahir dari pekerjaan yang biasanya dikerjakan manual, satu per satu."
  },

  produk: [
    {
      id: "gantiin",
      tampil: true,
      nama: "Gantiin",
      jenis: "Aplikasi desktop",
      label: "Offline",
      deskripsi: "Ganti nama file bukti potong dan faktur pajak secara massal. Ratusan file beres sekaligus, tanpa rename satu per satu.",
      fitur: "Rename ratusan file bukti potong dan faktur pajak sekaligus\nNama file baru rapi dan seragam\nBerjalan offline: file tidak diunggah ke mana-mana",
      cocokUntuk: "Staf pajak dan akuntan\nSiapa saja yang rutin merapikan file PDF hasil scan",
      harga: 0,
      hargaCoret: 0,
      catatanHarga: "",
      teksTombol: "",
      link: "",
      linkBeli: "",
      linkDemo: "",
      store: "",
      versi: "",
      berkas: "",
      sha256: "",
      virustotal: "",
      peraga: {
        tipe: "rename",
        baris: [
          { lama: "scan_0012.pdf", baru: "BuktiPotong_2026-03_PT Maju Jaya.pdf" },
          { lama: "scan_0013.pdf", baru: "BuktiPotong_2026-03_CV Sinar Abadi.pdf" },
          { lama: "IMG_20260402.pdf", baru: "Faktur_2026-04_Toko Berkah.pdf" }
        ],
        judul: "", kode: "", sub: "", gambar: ""
      }
    },
    {
      id: "excelcompare",
      tampil: true,
      nama: "Excel Compare",
      jenis: "Aplikasi desktop",
      label: "Offline",
      deskripsi: "Bandingkan dua file Excel yang mirip dan langsung lihat sel mana yang berbeda. Cocok untuk mengecek rekap versi lama dan versi baru.",
      fitur: "Bandingkan dua file Excel yang mirip\nSel yang berbeda langsung ditandai\nBerjalan offline: data tetap di komputermu",
      cocokUntuk: "Mengecek rekap versi lama dan versi baru\nMencari perubahan angka tanpa mencocokkan manual",
      harga: 0,
      hargaCoret: 0,
      catatanHarga: "",
      teksTombol: "",
      link: "",
      linkBeli: "",
      linkDemo: "",
      store: "",
      versi: "",
      berkas: "",
      sha256: "",
      virustotal: "",
      peraga: { tipe: "excel", baris: [], judul: "", kode: "", sub: "", gambar: "" }
    },
    {
      id: "ebooksql",
      tampil: true,
      nama: "Ebook SQL Dasar dan Menengah",
      jenis: "Ebook",
      label: "",
      deskripsi: "Belajar SQL dari dasar sampai menengah dengan praktek langkah demi langkah. Mulai dari SELECT pertama sampai query yang dipakai di kerjaan.",
      fitur: "Dari SELECT pertama sampai query yang dipakai di kerjaan\nPraktek langkah demi langkah",
      cocokUntuk: "Pemula yang ingin mulai belajar SQL\nOrang kantor yang sering mengolah data",
      harga: 0,
      hargaCoret: 0,
      catatanHarga: "",
      teksTombol: "Download ebook",
      link: "",
      linkBeli: "",
      linkDemo: "",
      store: "",
      versi: "",
      berkas: "",
      sha256: "",
      virustotal: "",
      peraga: {
        tipe: "buku",
        baris: [],
        judul: "SQL Dasar dan Menengah",
        kode: "SELECT nama, SUM(nilai)\nFROM transaksi\nGROUP BY nama;",
        sub: "Praktek langkah demi langkah",
        gambar: ""
      }
    }
  ],

  daftarHarga: {
    tampil: false,
    judul: "Daftar harga",
    pengantar: "Harga sekali bayar, tanpa langganan. Pembayaran dikonfirmasi lewat WhatsApp."
  },

  alasan: {
    tampil: true,
    judul: "Kenapa Buatin Dong",
    pengantar: "Dibuat oleh orang yang juga mengerjakan kerjaan kantor yang sama.",
    daftar: [
      { judul: "Jalan offline", teks: "File pajak dan data kerjamu diproses di komputermu sendiri, tidak diunggah ke mana-mana." },
      { judul: "Dari masalah nyata", teks: "Setiap aplikasi menjawab satu pekerjaan berulang yang biasanya makan waktu berjam-jam." },
      { judul: "Bisa request", teks: "Ada fitur yang kurang atau kerjaan lain yang bikin capek? Tempel di papan request." }
    ]
  },

  keamanan: {
    tampil: true
  },

  jasa: {
    tampil: true,
    judul: "Belum ada yang pas? Buatin aja.",
    pengantar: "Selain produk di atas, Buatin Dong juga menerima pembuatan aplikasi dan bantuan IT lain sesuai kebutuhanmu.",
    daftar: [
      { judul: "Aplikasi desktop", teks: "Alat bantu offline untuk pekerjaan rutin di kantor.", harga: "" },
      { judul: "Aplikasi Android", teks: "Aplikasi sederhana untuk kebutuhan usaha atau komunitas.", harga: "" },
      { judul: "Otomasi Excel", teks: "Rekap, gabung, dan cek data tanpa copy-paste manual.", harga: "" },
      { judul: "Database dan SQL", teks: "Query, laporan, dan perapian data.", harga: "" }
    ]
  },

  testimoni: [],

  papan: {
    tampil: true,
    formAction: "",
    fields: { jenis: "", produk: "", pesan: "", nama: "", kontak: "" },
    csv: ""
  },

  donasi: {
    trakteer: "",
    qrisGambar: "",
    judul: "Semuanya gratis. Mau traktir?",
    teks: "Aplikasi dan ebook Buatin Dong boleh dipakai tanpa bayar. Kalau ada yang menghemat waktumu, traktiranmu membantu aplikasi berikutnya dibuat.",
    ajakSetelahDownload: true
  },

  /* Halaman /tentang/. Sengaja sedikit info: cukup panggilan, satu kalimat
     peran, cerita singkat, dan cara menghubungi. */
  tentang: {
    tampil: true,
    sapaan: "Halo, saya yang di balik Buatin Dong.",
    panggilan: "",
    peran: "Orang kantor yang mengerjakan urusan pajak, Excel, dan data, lalu membuat alat bantunya sendiri.",
    foto: "",
    cerita: "Buatin Dong berawal dari pekerjaan kantor yang itu-itu saja: rename ratusan file, mencocokkan dua rekap, menulis query yang sama berulang kali.\n\nDaripada dikerjakan manual terus, saya buatkan alatnya. Yang terasa membantu, saya rapikan dan bagikan di sini.",
    keahlian: "Aplikasi desktop, Otomasi Excel, SQL, Aplikasi Android",
    teksWhatsapp: "Chat di WhatsApp",
    pesanWhatsapp: "Halo Buatin Dong, saya mau tanya-tanya.",
    catatanBalas: "Biasanya dibalas dalam 1×24 jam pada hari kerja.",
    tautan: []
  }
};

/* Bentuk satu item baru untuk setiap daftar (dipakai admin saat menambah
   item, dan oleh pembersih data untuk daftar yang bawaannya kosong). */
export const TEMPLATE_ITEM = {
  "produk": {
    id: "", tampil: true, nama: "Produk baru", jenis: "Aplikasi desktop", label: "",
    deskripsi: "", harga: 0, hargaCoret: 0, catatanHarga: "", teksTombol: "",
    link: "", linkBeli: "", linkDemo: "", store: "",
    versi: "", berkas: "", sha256: "", virustotal: "",
    detail: "", fitur: "", cocokUntuk: "", kebutuhan: "",
    video: "", infoDemo: "", sematkanDemo: false,
    galeri: [], faq: [], catatanRilis: "",
    peraga: { tipe: "gambar", baris: [], judul: "", kode: "", sub: "", gambar: "" }
  },
  "produk.galeri": { gambar: "", keterangan: "" },
  "produk.faq": { tanya: "", jawab: "" },
  "produk.peraga.baris": { lama: "", baru: "" },
  "alasan.daftar": { judul: "", teks: "" },
  "jasa.daftar": { judul: "", teks: "", harga: "" },
  "testimoni": { teks: "", nama: "", peran: "" },
  "tentang.tautan": { label: "", url: "" }
};

const KUNCI_URL = new Set([
  "link", "linkBeli", "linkDemo", "store", "virustotal", "trakteer",
  "qrisGambar", "gambar", "formAction", "csv", "foto", "url", "video"
]);

/* Hanya izinkan http(s), mailto, tel, dan alamat relatif (mis. "qris.png"
   atau "/api/berkas/..."). Selain itu (javascript:, data:, dst.) dikosongkan. */
export function urlAman(nilai) {
  const s = String(nilai || "").trim();
  if (!s) return "";
  const m = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(s);
  if (!m) return s;
  return ["http", "https", "mailto", "tel"].includes(m[1].toLowerCase()) ? s : "";
}

function bersihkan(nilai, contoh, jalur, kunci) {
  if (typeof contoh === "string") {
    if (typeof nilai !== "string" && typeof nilai !== "number") return contoh;
    const s = String(nilai).slice(0, 4000);
    return KUNCI_URL.has(kunci) ? urlAman(s) : s;
  }
  if (typeof contoh === "number") {
    // harga ditulis bebas ("49.000", "Rp 49rb" -> hanya angkanya), selalu bilangan bulat >= 0
    const n = typeof nilai === "string" ? Number(nilai.replace(/[^\d]/g, "") || NaN) : Number(nilai);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : contoh;
  }
  if (typeof contoh === "boolean") return typeof nilai === "boolean" ? nilai : contoh;
  if (Array.isArray(contoh)) {
    if (!Array.isArray(nilai)) return contoh;
    const tpl = TEMPLATE_ITEM[jalur] || contoh[0];
    if (!tpl) return [];
    return nilai.slice(0, 100).map((v) => bersihkan(v, tpl, jalur));
  }
  if (contoh && typeof contoh === "object") {
    const hasil = {};
    const sumber = nilai && typeof nilai === "object" && !Array.isArray(nilai) ? nilai : {};
    for (const k of Object.keys(contoh)) {
      hasil[k] = bersihkan(sumber[k], contoh[k], jalur ? jalur + "." + k : k, k);
    }
    return hasil;
  }
  return contoh;
}

/* Gabungkan data tersimpan dengan bawaan: kunci yang tidak dikenal dibuang,
   tipe yang salah diganti nilai bawaan, field baru otomatis terisi. */
export function rapikanConfig(data) {
  const hasil = bersihkan(data, DEFAULT_CONFIG, "", "");
  // id produk wajib unik dan aman dipakai di URL/atribut
  const terpakai = new Set();
  hasil.produk.forEach((p, i) => {
    let id = String(p.id || p.nama || "produk").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "produk";
    const dasar = id;
    let n = 2;
    while (terpakai.has(id)) id = dasar + "-" + n++;
    terpakai.add(id);
    p.id = id;
    if (!["rename", "excel", "buku", "gambar", "tidak"].includes(p.peraga.tipe)) p.peraga.tipe = "gambar";
  });
  return hasil;
}

export function formatRupiah(n) {
  return "Rp " + new Intl.NumberFormat("id-ID").format(Math.round(Number(n) || 0));
}
