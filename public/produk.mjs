/* Halaman produk.
     /produk/         katalog semua produk
     /produk/<id>/    detail satu produk (fitur, demo, video, galeri, FAQ, keamanan)
   Isi diatur dari admin → Produk & harga → bagian "Halaman detail". */
import { urlAman, formatRupiah } from "./default-config.mjs";
import { $, el, muatConfig, linkWhatsapp, pasangGulir, isiUmum } from "./umum.mjs";
import { uiProduk, linkDetail } from "./produk-ui.mjs";

pasangGulir();
const C = await muatConfig();
isiUmum(C);
if (!(C.donasi.trakteer || C.donasi.qrisGambar)) document.querySelectorAll("[data-donasi]").forEach((e) => e.remove());

const { aksiProduk, elTombol, elHarga, elPeraga, elLabel } = uiProduk(C);
const akar = $("#halaman-produk");
const pratinjau = new URLSearchParams(location.search).has("pratinjau");
const produkTampil = C.produk.filter((p) => p.tampil);

const baris = (s) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);
const paragraf = (s) => String(s || "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);

function setMeta(judul, deskripsi) {
  document.title = judul;
  document.querySelector('meta[name="description"]')?.setAttribute("content", deskripsi);
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", judul);
  document.querySelector('meta[property="og:description"]')?.setAttribute("content", deskripsi);
}

function remah(...item) {
  const ol = el("ol");
  item.forEach(([teks, href]) => ol.append(el("li", {}, href ? el("a", { href, text: teks }) : el("span", { "aria-current": "page", text: teks }))));
  return el("nav", { class: "remah", "aria-label": "Lokasi halaman" }, ol);
}

function bagian(judul, ...isi) {
  return el("section", { class: "bagian-detail" }, el("h2", { text: judul }), ...isi);
}

function elHargaAtauGratis(p) {
  return elHarga(p) || el("div", { class: "harga-produk" }, el("strong", { text: "Gratis" }),
    p.catatanHarga ? el("small", { text: p.catatanHarga }) : null);
}

function elAksi(p) {
  const tombol = aksiProduk(p).map((t) =>
    p.sematkanDemo && t.href === p.linkDemo ? { ...t, href: "#demo", teks: "Coba demonya" } : t);
  if (!tombol.length) return el("div", { class: "aksi" }, el("a", { class: "tombol tombol-utama", "aria-disabled": "true", text: "Segera tersedia" }));
  return el("div", { class: "aksi" }, tombol.map((t) => elTombol(t, p)));
}

function linkTanya(p) {
  const wa = linkWhatsapp(C, "Halo " + C.situs.nama + ", saya mau tanya soal " + p.nama + ".");
  if (!wa) return null;
  return el("a", { class: "tanya-wa", href: wa, target: "_blank", rel: "noopener", text: "Ada pertanyaan? Tanya soal " + p.nama + " lewat WhatsApp" });
}

/* YouTube → alamat embed tanpa cookie. Video lain cukup jadi tautan. */
function idYoutube(u) {
  try {
    const x = new URL(u);
    let id = "";
    if (/(^|\.)youtu\.be$/.test(x.hostname)) id = x.pathname.slice(1);
    else if (/(^|\.)youtube\.com$/.test(x.hostname)) {
      id = x.searchParams.get("v") || (x.pathname.match(/\/(shorts|embed|live)\/([\w-]+)/) || [])[2] || "";
    }
    return /^[\w-]{6,20}$/.test(id) ? id : "";
  } catch { return ""; }
}

/* ---------- katalog ---------- */
function tampilKatalog() {
  setMeta("Semua produk — " + C.situs.nama, C.bagianProduk.pengantar || C.situs.deskripsi);
  akar.append(
    remah(["Beranda", "/"], ["Produk"]),
    el("header", { class: "kepala-detail" },
      el("h1", { text: C.bagianProduk.judul || "Semua produk" }),
      el("p", { class: "ringkas", text: C.bagianProduk.pengantar })));
  const ul = el("ul", { class: "katalog" });
  produkTampil.forEach((p) => ul.append(el("li", {},
    el("a", { class: "kartu-katalog", href: linkDetail(p) },
      elPeraga(p) || el("div", { class: "peraga peraga-gambar", "aria-hidden": "true" }, el("div", { class: "kosong", text: p.nama })),
      el("div", { class: "isi-kartu" },
        elLabel(p),
        el("h2", { text: p.nama }),
        el("p", { text: p.deskripsi }),
        el("span", { class: "harga-ringkas", text: p.harga > 0 ? formatRupiah(p.harga) : "Gratis" }),
        el("span", { class: "lihat", text: "Lihat detail →" }))))));
  if (!produkTampil.length) ul.append(el("li", { text: "Produk segera hadir." }));
  akar.append(ul);
}

/* ---------- detail ---------- */
function tampilDetail(p) {
  setMeta(p.nama + " — " + C.situs.nama, p.deskripsi || C.situs.deskripsi);
  const peraga = elPeraga(p);

  akar.append(remah(["Beranda", "/"], ["Produk", "/produk/"], [p.nama]));
  if (!p.tampil) akar.append(el("p", { class: "catatan-sembunyi", text: "Produk ini disembunyikan dari situs. Halaman ini hanya terlihat di pratinjau." }));

  /* pembuka */
  akar.append(el("header", { class: "pembuka-produk" + (peraga ? "" : " tanpa-peraga") },
    el("div", {},
      elLabel(p),
      el("h1", { text: p.nama }),
      el("p", { class: "ringkas", text: p.deskripsi }),
      elHargaAtauGratis(p),
      elAksi(p),
      p.versi ? el("p", { class: "versi", text: "Versi " + p.versi + (p.berkas ? " · " + p.berkas : "") }) : null,
      linkTanya(p)),
    peraga));

  /* demo (paling berguna untuk aplikasi web) */
  if (p.linkDemo) {
    const isi = [];
    if (p.sematkanDemo) {
      let host = p.linkDemo;
      try { host = new URL(p.linkDemo).host; } catch {}
      isi.push(el("div", { class: "bingkai-demo" },
        el("div", { class: "bilah-demo" },
          el("span", { class: "titik", "aria-hidden": "true" }, el("i"), el("i"), el("i")),
          el("span", { class: "alamat-demo", text: host }),
          el("a", { href: p.linkDemo, target: "_blank", rel: "noopener", text: "Buka di tab baru ↗" })),
        el("iframe", {
          src: urlAman(p.linkDemo), title: "Demo " + p.nama, loading: "lazy",
          sandbox: "allow-scripts allow-same-origin allow-forms allow-popups allow-downloads",
          referrerpolicy: "strict-origin-when-cross-origin"
        })));
      isi.push(el("p", { class: "catatan-demo", text: "Kalau demo tidak muncul di bingkai ini, buka di tab baru. Beberapa aplikasi web tidak mengizinkan ditampilkan di dalam halaman lain." }));
    } else {
      isi.push(el("div", { class: "aksi" }, el("a", { class: "tombol tombol-utama", href: p.linkDemo, target: "_blank", rel: "noopener", text: "Buka demo ↗" })));
    }
    if (p.infoDemo) isi.push(el("div", { class: "info-demo" }, el("b", { text: "Info demo" }), el("p", { text: p.infoDemo })));
    const s = bagian("Coba demonya", ...isi);
    s.id = "demo";
    akar.append(s);
  }

  /* video */
  if (p.video) {
    const id = idYoutube(p.video);
    akar.append(bagian("Video", id
      ? el("div", { class: "video" }, el("iframe", {
          src: "https://www.youtube-nocookie.com/embed/" + id, title: "Video " + p.nama, loading: "lazy",
          allow: "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen", allowfullscreen: true,
          referrerpolicy: "strict-origin-when-cross-origin"
        }))
      : el("p", {}, el("a", { href: p.video, target: "_blank", rel: "noopener", text: "Tonton video " + p.nama + " ↗" }))));
  }

  /* penjelasan + fitur */
  const fitur = baris(p.fitur), cocok = baris(p.cocokUntuk), butuh = baris(p.kebutuhan), cerita = paragraf(p.detail);
  if (cerita.length || fitur.length || cocok.length || butuh.length) {
    const kiri = el("div", { class: "kolom-utama" });
    if (cerita.length) kiri.append(el("h2", { text: "Tentang " + p.nama }), ...cerita.map((t) => el("p", { text: t })));
    if (fitur.length) kiri.append(el("h2", { text: "Yang bisa dilakukan" }), el("ul", { class: "daftar-centang" }, fitur.map((f) => el("li", { text: f }))));
    const kanan = el("aside", { class: "kolom-samping" });
    if (cocok.length) kanan.append(el("div", { class: "kartu-info" }, el("h3", { text: "Cocok untuk" }), el("ul", {}, cocok.map((f) => el("li", { text: f })))));
    if (butuh.length) kanan.append(el("div", { class: "kartu-info" }, el("h3", { text: "Kebutuhan" }), el("ul", {}, butuh.map((f) => el("li", { text: f })))));
    akar.append(el("section", { class: "bagian-detail isi-detail" + (kanan.children.length ? "" : " satu-kolom") }, kiri, kanan.children.length ? kanan : null));
  }

  /* galeri */
  const galeri = p.galeri.filter((g) => urlAman(g.gambar));
  if (galeri.length) {
    akar.append(bagian("Tangkapan layar", el("ul", { class: "galeri" }, galeri.map((g) => el("li", {},
      el("figure", {},
        el("a", { href: g.gambar, target: "_blank", rel: "noopener" },
          el("img", { src: g.gambar, alt: g.keterangan || "Tangkapan layar " + p.nama, loading: "lazy" })),
        g.keterangan ? el("figcaption", { text: g.keterangan }) : null))))));
  }

  /* keamanan file */
  if (p.sha256 || p.virustotal) {
    const isi = el("dl", { class: "data-rilis" });
    if (p.berkas) isi.append(el("dt", { text: "File" }), el("dd", { text: p.berkas + (p.versi ? " (versi " + p.versi + ")" : "") }));
    if (p.sha256) {
      const salin = el("button", { type: "button", class: "salin", text: "Salin" });
      salin.addEventListener("click", () => {
        const ok = () => { salin.textContent = "Tersalin"; setTimeout(() => (salin.textContent = "Salin"), 1800); };
        try { navigator.clipboard.writeText(p.sha256).then(ok, () => (salin.textContent = "Blok lalu salin")); }
        catch { salin.textContent = "Blok lalu salin"; }
      });
      isi.append(el("dt", { text: "SHA-256" }), el("dd", {}, el("code", { text: p.sha256 }), salin));
    }
    if (p.virustotal) isi.append(el("dt", { text: "VirusTotal" }), el("dd", {}, el("a", { href: p.virustotal, target: "_blank", rel: "noopener", text: "Lihat hasil scan ↗" })));
    akar.append(bagian("Cara memastikan file aman", isi,
      el("p", { class: "catatan-demo" }, "Cocokkan hash file yang kamu unduh dengan SHA-256 di atas. ",
        C.keamanan.tampil ? el("a", { href: "/#keamanan", text: "Lihat caranya" }) : null)));
  }

  /* catatan rilis */
  if (baris(p.catatanRilis).length) {
    akar.append(bagian("Catatan rilis", el("div", { class: "catatan-rilis", text: p.catatanRilis.trim() })));
  }

  /* FAQ */
  const faq = p.faq.filter((f) => f.tanya);
  if (faq.length) {
    akar.append(bagian("Pertanyaan yang sering muncul", el("div", { class: "faq" },
      faq.map((f) => el("details", {}, el("summary", { text: f.tanya }), el("p", { text: f.jawab }))))));
  }

  /* ajakan penutup */
  akar.append(el("section", { class: "penutup-produk" },
    el("div", {}, el("h2", { text: p.harga > 0 ? "Siap pakai " + p.nama + "?" : "Pakai " + p.nama + " sekarang" }), elHargaAtauGratis(p)),
    el("div", {}, elAksi(p), linkTanya(p))));

  /* produk lain */
  const lain = produkTampil.filter((x) => x.id !== p.id).slice(0, 3);
  if (lain.length) {
    akar.append(bagian("Produk lainnya", el("ul", { class: "produk-lain" }, lain.map((x) => el("li", {},
      el("a", { href: linkDetail(x) },
        el("span", { class: "jenis", text: x.jenis }),
        el("b", { text: x.nama }),
        el("span", { class: "harga-ringkas", text: x.harga > 0 ? formatRupiah(x.harga) : "Gratis" })))))));
  }
}

function tampilTidakAda() {
  setMeta("Produk tidak ditemukan — " + C.situs.nama, C.situs.deskripsi);
  akar.append(remah(["Beranda", "/"], ["Produk", "/produk/"], ["Tidak ditemukan"]),
    el("header", { class: "kepala-detail" },
      el("h1", { text: "Produk ini tidak ditemukan." }),
      el("p", { class: "ringkas" }, "Mungkin namanya sudah berubah. ", el("a", { href: "/produk/", text: "Lihat semua produk" }))));
}

/* ---------- arahkan ---------- */
const cocok = location.pathname.match(/^\/produk\/([^/]+)\/?$/);
const idDiminta = cocok ? decodeURIComponent(cocok[1]) : new URLSearchParams(location.search).get("id");
if (!idDiminta) tampilKatalog();
else {
  const p = C.produk.find((x) => x.id === idDiminta && (x.tampil || pratinjau));
  if (p) tampilDetail(p); else tampilTidakAda();
}
document.getElementById("isi").setAttribute("aria-busy", "false");
