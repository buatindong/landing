/* Halaman publik: ambil pengaturan dari /api/config lalu isi halaman.
   Semua teks dari pengaturan dimasukkan lewat textContent (tidak ada HTML mentah). */
import { DEFAULT_CONFIG, rapikanConfig, urlAman, formatRupiah } from "./default-config.mjs";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

function el(tag, attr = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "href" || k === "src") e.setAttribute(k, urlAman(v) || "#");
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const a of anak.flat()) if (a !== null && a !== undefined && a !== false) e.append(a);
  return e;
}

const ambil = (obj, jalur) => jalur.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

/* ---------- muat pengaturan ---------- */
async function muatConfig() {
  // ?pratinjau = tampilkan draf dari halaman admin (hanya di browser ini, belum disimpan)
  if (new URLSearchParams(location.search).has("pratinjau")) {
    try {
      const draf = JSON.parse(localStorage.getItem("buatindong-pratinjau"));
      if (draf) {
        document.body.append(el("div", { class: "pratinjau", text: "Pratinjau draf — belum disimpan" }));
        return rapikanConfig(draf);
      }
    } catch {}
  }
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const r = await fetch("/api/config", { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error(r.status);
    return rapikanConfig(await r.json());
  } catch {
    return rapikanConfig(DEFAULT_CONFIG);
  }
}

/* ---------- header menempel + tombol kembali ke atas ----------
   Dipasang sebelum pengaturan dimuat supaya langsung berfungsi. */
{
  const kepala = $(".kepala");
  const keAtas = $("#ke-atas");
  const progres = $("#progres-gulir");
  const KELILING = 2 * Math.PI * 25;
  let menunggu = false;
  const perbarui = () => {
    menunggu = false;
    const y = window.scrollY;
    const maks = document.documentElement.scrollHeight - window.innerHeight;
    kepala.classList.toggle("tergulir", y > 8);
    const tampil = y > window.innerHeight * 1.2;
    keAtas.classList.toggle("tampil", tampil);
    keAtas.tabIndex = tampil ? 0 : -1;
    keAtas.setAttribute("aria-hidden", String(!tampil));
    progres.style.strokeDashoffset = String(KELILING * (1 - (maks > 0 ? Math.min(1, y / maks) : 0)));
  };
  window.addEventListener("scroll", () => { if (!menunggu) { menunggu = true; requestAnimationFrame(perbarui); } }, { passive: true });
  window.addEventListener("resize", perbarui);
  keAtas.addEventListener("click", () => {
    const halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: halus ? "smooth" : "auto" });
    $(".logo").focus({ preventScroll: true });
  });
  perbarui();
}

const C = await muatConfig();
const produkTampil = C.produk.filter((p) => p.tampil);
const bagianAktif = {
  harga: C.daftarHarga.tampil && produkTampil.length > 0,
  alasan: C.alasan.tampil && C.alasan.daftar.length > 0,
  keamanan: C.keamanan.tampil,
  jasa: C.jasa.tampil,
  papan: C.papan.tampil
};

/* ---------- teks umum ---------- */
document.title = C.situs.judulHalaman || C.situs.nama;
$('meta[name="description"]')?.setAttribute("content", C.situs.deskripsi);
$('meta[property="og:title"]')?.setAttribute("content", C.situs.nama);
$('meta[property="og:description"]')?.setAttribute("content", C.situs.deskripsi);
$$("[data-isi]").forEach((e) => {
  const v = ambil(C, e.dataset.isi);
  if (typeof v === "string") e.textContent = v;
});
$("#tahun").textContent = new Date().getFullYear();

// bagian yang dimatikan: hapus section-nya dan semua tautan ke sana
for (const [nama, aktif] of Object.entries(bagianAktif)) {
  $$(`[data-bagian="${nama}"]`).forEach((e) => { if (aktif) e.hidden = false; else e.remove(); });
}

/* hero */
const catatanHero = $("#catatan-hero");
if (C.hero.catatan) {
  const stempel = $("#stempel");
  stempel.textContent = "";
  const kata = (C.hero.stempel || "").trim().split(/\s+/);
  const tengah = Math.ceil(kata.length / 2);
  stempel.append(kata.slice(0, tengah).join(" "), el("br"), kata.slice(tengah).join(" "), el("small", { text: C.situs.nama }));
  if (!C.hero.stempel) stempel.remove();
  const jadinya = $("#jadinya");
  if (C.hero.jadinya) { jadinya.textContent = "jadinya: "; jadinya.append(el("b", { text: C.hero.jadinya })); }
  else jadinya.remove();
  catatanHero.setAttribute("aria-label", "Catatan tempel bertuliskan: " + C.hero.catatan +
    (C.hero.stempel ? ". Diberi stempel " + C.hero.stempel : "") + (C.hero.jadinya ? ", jadinya " + C.hero.jadinya + "." : ""));
} else {
  catatanHero.remove();
}
if (!C.hero.tombolKedua) $('.hero [data-isi="hero.tombolKedua"]')?.remove();

/* pengumuman */
if (C.pengumuman.tampil && C.pengumuman.teks) {
  const p = $("#pengumuman");
  p.append(C.pengumuman.teks);
  if (C.pengumuman.link) p.append(el("a", { href: C.pengumuman.link, text: C.pengumuman.teksLink || "Lihat" }));
  p.hidden = false;
}

/* ---------- donasi ---------- */
const D = C.donasi;
const adaDonasi = !!(D.trakteer || D.qrisGambar);
const dialog = $("#dialog-donasi");
$$("[data-trakteer]").forEach((a) => { if (D.trakteer) a.href = urlAman(D.trakteer); else a.remove(); });
$$("[data-qris]").forEach((e) => {
  if (!D.qrisGambar) { e.remove(); return; }
  (e.tagName === "IMG" ? e : e.querySelector("img")).src = urlAman(D.qrisGambar);
});
if (!adaDonasi) $$("[data-donasi]").forEach((e) => e.remove());
$("#tutup-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

function ajakTraktir(namaProduk) {
  if (!adaDonasi || !D.ajakSetelahDownload || typeof dialog.showModal !== "function") return;
  try { if (sessionStorage.getItem("buatindong-diajak")) return; sessionStorage.setItem("buatindong-diajak", "1"); } catch {}
  $("#teks-dialog").textContent = namaProduk + " gratis. Kalau nanti terasa membantu kerjaanmu, kamu bisa traktir " + C.situs.nama + ".";
  setTimeout(() => dialog.showModal(), 300);
}

/* ---------- harga & tombol produk ---------- */
function linkWhatsapp(p) {
  let nomor = (C.kontak.whatsapp || "").replace(/\D/g, "");
  if (!nomor) return "";
  if (nomor.startsWith("0")) nomor = "62" + nomor.slice(1);
  const pesan = (C.kontak.templatePesan || "")
    .replaceAll("{produk}", p.nama).replaceAll("{harga}", formatRupiah(p.harga));
  return "https://wa.me/" + nomor + (pesan ? "?text=" + encodeURIComponent(pesan) : "");
}

/* Menentukan tombol untuk satu produk.
   Gratis : Microsoft Store > link download. Berbayar: Store > linkBeli > WhatsApp. */
function aksiProduk(p) {
  const berbayar = p.harga > 0;
  const tombol = [];
  if (berbayar) {
    const beli = p.store || p.linkBeli || linkWhatsapp(p);
    if (beli) {
      tombol.push({
        href: beli,
        teks: p.teksTombol || (p.store ? "Beli di Microsoft Store" : "Beli " + formatRupiah(p.harga)),
        utama: true
      });
    }
    if (p.link) tombol.push({ href: p.link, teks: "Coba versi gratis" });
  } else {
    if (p.store) tombol.push({ href: p.store, teks: "Dapatkan di Microsoft Store", utama: true, ajak: true });
    if (p.link) tombol.push({
      href: p.link,
      teks: p.store ? "Download langsung" : (p.teksTombol || "Download " + p.nama),
      utama: !p.store, ajak: true
    });
  }
  if (p.linkDemo) tombol.push({ href: p.linkDemo, teks: "Lihat demo" });
  return tombol;
}

function elTombol(t, p) {
  const a = el("a", {
    class: "tombol" + (t.utama ? " tombol-utama" : ""),
    href: t.href, text: t.teks
  });
  if (!/^#/.test(t.href)) { a.target = "_blank"; a.rel = "noopener"; }
  if (t.ajak) a.addEventListener("click", () => ajakTraktir(p.nama));
  return a;
}

function elHarga(p) {
  if (!(p.harga > 0)) return null;
  const wadah = el("div", { class: "harga-produk" });
  wadah.append(el("strong", { text: formatRupiah(p.harga) }));
  if (p.hargaCoret > p.harga) {
    wadah.append(el("s", { text: formatRupiah(p.hargaCoret) }));
    wadah.append(el("span", { class: "diskon", text: "Hemat " + Math.round((1 - p.harga / p.hargaCoret) * 100) + "%" }));
  }
  if (p.catatanHarga) wadah.append(el("small", { text: p.catatanHarga }));
  return wadah;
}

const panah = () => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("fill", "none");
  s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M5 12h14M13 6l6 6-6 6");
  s.append(path);
  return s;
};

function elPeraga(p) {
  const g = p.peraga;
  if (g.tipe === "tidak") return null;
  const wadah = el("div", { class: "peraga", "aria-hidden": "true" });
  const bilah = () => el("div", { class: "bilah" }, el("i"), el("i"), el("i"), el("span", { text: p.nama }));

  if (g.tipe === "rename") {
    const isi = el("div", { class: "isi-peraga" });
    (g.baris.length ? g.baris : [{ lama: "file_lama.pdf", baru: "File_Baru.pdf" }]).forEach((b) =>
      isi.append(el("div", { class: "baris-file" }, el("span", { class: "lama", text: b.lama }), panah(), el("span", { class: "baru", text: b.baru }))));
    wadah.append(bilah(), isi);
  } else if (g.tipe === "excel") {
    const tabel = (nama, nilai) => el("table", {},
      el("caption", { text: nama }),
      el("tr", {}, el("th", { text: "Kode" }), el("th", { text: "Nilai" })),
      el("tr", {}, el("td", { text: "A-01" }), el("td", { text: "1.250.000" })),
      el("tr", {}, el("td", { text: "A-02" }), el("td", { class: "beda", text: nilai })),
      el("tr", {}, el("td", { text: "A-03" }), el("td", { text: "450.000" })));
    wadah.append(bilah(), el("div", { class: "isi-peraga" },
      el("div", { class: "grid-excel" }, tabel("rekap_v1.xlsx", "980.000"), tabel("rekap_v2.xlsx", "890.000")),
      el("div", { class: "ringkas-beda", text: "1 sel berbeda: baris A-02, kolom Nilai" })));
  } else if (g.tipe === "buku") {
    wadah.append(el("div", { class: "peraga-buku" }, el("div", { class: "sampul" },
      el("b", { text: g.judul || p.nama }),
      g.kode ? el("code", { text: g.kode }) : el("span"),
      el("small", { text: g.sub }))));
  } else {
    wadah.classList.add("peraga-gambar");
    wadah.append(bilah(), g.gambar
      ? el("img", { src: g.gambar, alt: "", loading: "lazy", width: "640", height: "480" })
      : el("div", { class: "kosong", text: p.nama }));
  }
  return wadah;
}

function elLabel(p) {
  const wadah = el("div", { class: "label-jenis" });
  if (p.jenis) wadah.append(el("span", { text: p.jenis }));
  p.label.split(",").map((s) => s.trim()).filter(Boolean).forEach((l) =>
    wadah.append(el("span", { class: /offline/i.test(l) ? "offline" : "", text: l })));
  wadah.append(p.harga > 0
    ? el("span", { class: "harga-label", text: "Berbayar" })
    : el("span", { class: "gratis", text: "Gratis" }));
  return wadah;
}

/* ---------- daftar produk ---------- */
const daftarProduk = $("#daftar-produk");
produkTampil.forEach((p) => {
  const peraga = elPeraga(p);
  const tombol = aksiProduk(p);
  const teks = el("div", {}, elLabel(p), el("h3", { text: p.nama }), el("p", { text: p.deskripsi }), elHarga(p));

  if (tombol.length) {
    teks.append(el("div", { class: "aksi" }, tombol.map((t) => elTombol(t, p))));
    if (bagianAktif.keamanan && (p.link || p.store)) {
      teks.append(el("a", { class: "menyusul", href: "#keamanan",
        text: (p.versi ? "Versi " + p.versi + ". " : "") + "Cara memastikan file ini aman" }));
    }
  } else {
    teks.append(el("a", { class: "tombol tombol-utama", "aria-disabled": "true", text: "Segera tersedia" }));
    if (bagianAktif.papan) {
      teks.append(el("a", { class: "menyusul", href: "#papan", text: "Mau dikabari waktu rilis? Tempel catatan di papan request" }));
    }
  }
  daftarProduk.append(el("article", { class: "produk" + (peraga ? "" : " tanpa-peraga"), id: "produk-" + p.id }, peraga, teks));
});
if (!produkTampil.length) daftarProduk.append(el("p", { class: "rilis-kosong", text: "Produk segera hadir." }));

/* ---------- daftar harga ---------- */
if (bagianAktif.harga) {
  const ul = $("#kartu-harga");
  produkTampil.forEach((p) => {
    const t = aksiProduk(p)[0];
    ul.append(el("li", {},
      el("span", { class: "jenis", text: p.jenis }),
      el("h3", { text: p.nama }),
      elHarga(p) || el("div", { class: "harga-produk" }, el("strong", { text: "Gratis" }), p.catatanHarga ? el("small", { text: p.catatanHarga }) : null),
      t ? elTombol({ ...t, utama: true }, p) : el("a", { class: "tombol", href: "#produk-" + p.id, text: "Lihat detail" })));
  });
}

/* ---------- alasan & jasa ---------- */
C.alasan.daftar.forEach((a) => $("#daftar-alasan").append(el("li", {}, el("h3", { text: a.judul }), el("p", { text: a.teks }))));
C.jasa.daftar.forEach((j) => $("#daftar-jasa").append(el("li", {},
  el("b", { text: j.judul }), el("span", { text: j.teks }),
  j.harga ? el("span", { class: "harga-jasa", text: j.harga }) : null)));
if (bagianAktif.jasa && C.kontak.whatsapp) {
  const nomor = C.kontak.whatsapp.replace(/\D/g, "").replace(/^0/, "62");
  const a = el("a", { class: "tombol", href: "https://wa.me/" + nomor, text: "Chat WhatsApp" });
  a.target = "_blank"; a.rel = "noopener";
  $("#aksi-jasa").append(a);
}

/* ---------- keamanan: tabel rilis ---------- */
if (bagianAktif.keamanan) {
  $("#alamat-resmi").textContent = C.situs.alamatResmi || (location.host + location.pathname.replace(/index\.html$/, ""));
  const tbody = $("#tabel-rilis");
  const rilis = produkTampil.filter((p) => p.sha256 || p.virustotal);
  rilis.forEach((p) => {
    const th = el("th", { scope: "row", text: p.nama + (p.versi ? " " + p.versi : "") });
    if (p.berkas) th.append(el("small", { text: p.berkas }));
    const tdHash = el("td");
    if (p.sha256) {
      const salin = el("button", { type: "button", class: "salin", text: "Salin", "aria-label": "Salin SHA-256 " + p.nama });
      salin.addEventListener("click", () => {
        const ok = () => { salin.textContent = "Tersalin"; setTimeout(() => (salin.textContent = "Salin"), 1800); };
        try { navigator.clipboard.writeText(p.sha256).then(ok, () => (salin.textContent = "Blok lalu salin")); }
        catch { salin.textContent = "Blok lalu salin"; }
      });
      tdHash.append(el("code", { text: p.sha256 }), salin);
    } else tdHash.textContent = "–";
    const tdVt = el("td");
    if (p.virustotal) {
      const a = el("a", { href: p.virustotal, text: "Lihat hasil scan" });
      a.target = "_blank"; a.rel = "noopener";
      tdVt.append(a);
    } else tdVt.textContent = "–";
    tbody.append(el("tr", {}, th, tdHash, tdVt));
  });
  if (rilis.length) $("#rilis-kosong").remove(); else $("#wadah-tabel").remove();
  const contoh = rilis.find((p) => p.berkas) || produkTampil.find((p) => p.berkas);
  if (contoh) $("#contoh-perintah").textContent = "Get-FileHash .\\" + contoh.berkas + " -Algorithm SHA256";
}

/* ---------- testimoni ---------- */
const testimoni = C.testimoni.filter((t) => t.teks);
if (testimoni.length) {
  const ul = $(".daftar-testimoni");
  testimoni.forEach((t) => ul.append(el("li", {},
    el("blockquote", { text: "“" + t.teks + "”" }),
    el("cite", { text: (t.nama || "Anonim") + (t.peran ? ", " + t.peran : "") }))));
  $("#testimoni").hidden = false;
}

document.getElementById("isi").setAttribute("aria-busy", "false");

/* menu menandai bagian yang sedang dibaca */
if ("IntersectionObserver" in window) {
  const tautan = $$("#nav a[href^='#']");
  const bagian = tautan.map((a) => document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
  const terlihat = new Map();
  const io = new IntersectionObserver((entri) => {
    entri.forEach((e) => terlihat.set(e.target.id, e.isIntersecting));
    const aktif = bagian.find((b) => terlihat.get(b.id));
    tautan.forEach((a) => {
      if (aktif && a.getAttribute("href") === "#" + aktif.id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }, { rootMargin: "-90px 0px -55% 0px" });
  bagian.forEach((b) => io.observe(b));
}
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();

/* ---------- papan sticky note ---------- */
if (bagianAktif.papan) {
  const P = C.papan;
  const select = $("#f-produk");
  produkTampil.forEach((p) => select.append(el("option", { value: p.nama, text: p.nama })));

  const dinding = $("#dinding");
  const miring = [-2.2, 1.6, -0.8, 2.4, -1.6, 0.9, -2.8, 1.2];
  const KUNCI_LOKAL = "buatindong-catatan-saya";
  const bacaLokal = () => { try { return JSON.parse(localStorage.getItem(KUNCI_LOKAL)) || []; } catch { return []; } };
  const simpanLokal = (d) => { try { localStorage.setItem(KUNCI_LOKAL, JSON.stringify(d.slice(0, 10))); } catch {} };

  function buatCatatan(c, i, menunggu) {
    const jenis = ["Request", "Feedback", "Lapor bug", "Info"].includes(c.jenis) ? c.jenis : "Request";
    const e = el("article", { class: "catatan", role: "listitem", "data-jenis": jenis });
    e.style.transform = "rotate(" + miring[i % miring.length] + "deg)";
    if (menunggu) e.append(el("span", { class: "tunggu", text: "Menunggu dicek" }));
    e.append(el("div", { text: c.pesan }));
    e.append(el("div", { class: "meta" },
      el("span", { text: (c.nama || "").trim() || "Anonim" }),
      el("span", { text: jenis + (c.produk && c.produk !== "Umum" ? " untuk " + c.produk : "") })));
    if (c.balasan) e.append(el("div", { class: "balasan" }, el("b", { text: "Balasan " + C.situs.nama + ": " }), c.balasan));
    return e;
  }

  function tampilkan(dariSheet) {
    dinding.textContent = "";
    const sudahAda = new Set(dariSheet.map((c) => (c.pesan || "").trim()));
    const lokal = bacaLokal().filter((c) => !sudahAda.has(c.pesan.trim()));
    simpanLokal(lokal);
    let i = 0;
    lokal.forEach((c) => dinding.append(buatCatatan(c, i++, true)));
    dariSheet.forEach((c) => dinding.append(buatCatatan(c, i++, false)));
    if (i === 0) dinding.append(buatCatatan({
      jenis: "Info", nama: C.situs.nama,
      pesan: "Papan ini masih kosong. Tempel request pertamamu, nanti muncul di sini setelah dicek."
    }, 1, false));
  }

  // parser CSV kecil (mendukung tanda kutip dan baris baru di dalam sel)
  function parseCsv(teks) {
    const baris = []; let sel = "", kolom = [], q = false;
    for (let k = 0; k < teks.length; k++) {
      const ch = teks[k];
      if (q) {
        if (ch === '"') { if (teks[k + 1] === '"') { sel += '"'; k++; } else q = false; }
        else sel += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { kolom.push(sel); sel = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && teks[k + 1] === "\n") k++;
        kolom.push(sel); baris.push(kolom); kolom = []; sel = "";
      } else sel += ch;
    }
    if (sel !== "" || kolom.length) { kolom.push(sel); baris.push(kolom); }
    return baris;
  }

  function muatPapan() {
    if (!P.csv) { tampilkan([]); return; }
    fetch(urlAman(P.csv), { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((teks) => {
        // urutan kolom tab "Papan": Tanggal, Nama, Jenis, Produk, Pesan, Balasan
        tampilkan(parseCsv(teks).slice(1)
          .filter((r) => r[4] && r[4].trim())
          .map((r) => ({ nama: r[1], jenis: r[2], produk: r[3], pesan: r[4], balasan: r[5] }))
          .slice(0, 60));
      })
      .catch(() => tampilkan([]));
  }
  muatPapan();

  const form = $("#form-catatan");
  const pesan = $("#f-pesan");
  const sisa = $("#f-sisa");
  const status = $("#f-status");
  const kirim = $("#f-kirim");
  const formSiap = !!(P.formAction && P.fields.pesan);

  if (!formSiap) {
    kirim.disabled = true;
    kirim.textContent = "Papan belum dibuka";
    status.textContent = "Form belum tersambung ke Google Form. Pemilik situs: isi bagian Papan request di halaman admin.";
  }
  pesan.addEventListener("input", () => { sisa.textContent = (280 - pesan.value.length) + " karakter lagi"; });

  $$("[data-isi-jenis]").forEach((a) => a.addEventListener("click", () => {
    const r = form.querySelector(`input[name="jenis"][value="${a.dataset.isiJenis}"]`);
    if (r) r.checked = true;
    setTimeout(() => pesan.focus({ preventScroll: true }), 400);
  }));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!formSiap) return;
    const teks = pesan.value.trim();
    if (teks.length < 5) {
      status.className = "pesan-status gagal";
      status.textContent = "Tulis catatannya dulu, minimal 5 karakter.";
      pesan.focus();
      return;
    }
    const data = {
      jenis: form.jenis.value, produk: form.produk.value, pesan: teks,
      nama: form.nama.value.trim(), kontak: form.kontak.value.trim()
    };
    const fd = new FormData();
    Object.keys(P.fields).forEach((k) => { if (P.fields[k]) fd.append(P.fields[k], data[k]); });

    kirim.disabled = true;
    kirim.textContent = "Menempel…";
    status.className = "pesan-status";
    status.textContent = "";

    // Google Form tidak mengizinkan membaca balasan (no-cors), jadi
    // permintaan yang terkirim tanpa error jaringan dianggap berhasil.
    fetch(urlAman(P.formAction), { method: "POST", mode: "no-cors", body: fd })
      .then(() => {
        const lokal = bacaLokal();
        lokal.unshift({ jenis: data.jenis, produk: data.produk, pesan: data.pesan, nama: data.nama });
        simpanLokal(lokal);
        const adaKontak = !!data.kontak;
        form.reset();
        sisa.textContent = "280 karakter lagi";
        status.textContent = adaKontak
          ? "Catatan tertempel. Tampil untuk semua orang setelah dicek, dan balasan bisa dikirim ke kontakmu."
          : "Catatan tertempel. Tampil untuk semua orang setelah dicek.";
        muatPapan();
      })
      .catch(() => {
        status.className = "pesan-status gagal";
        status.textContent = "Catatan belum terkirim karena koneksi terputus. Cek internetmu lalu tekan Tempel catatan lagi.";
      })
      .finally(() => { kirim.disabled = false; kirim.textContent = "Tempel catatan"; });
  });
}
