/* Tampilan produk yang dipakai bersama oleh beranda dan halaman detail produk:
   label, harga, tombol beli/download, dan peraga. */
import { formatRupiah } from "./default-config.mjs";
import { el, linkWhatsapp } from "./umum.mjs";

/* Alamat halaman detail satu produk. */
export const linkDetail = (p) => "/produk/" + encodeURIComponent(p.id) + "/";

/* C = pengaturan situs; ajakTraktir = fungsi opsional yang dipanggil setelah klik download gratis. */
export function uiProduk(C, ajakTraktir = () => {}) {
  /* ---------- harga & tombol produk ---------- */
  const linkBeliWhatsapp = (p) => linkWhatsapp(C, (C.kontak.templatePesan || "")
    .replaceAll("{produk}", p.nama).replaceAll("{harga}", formatRupiah(p.harga)));

  /* Menentukan tombol untuk satu produk.
     Gratis : Microsoft Store > link download. Berbayar: Store > linkBeli > WhatsApp. */
  function aksiProduk(p) {
    const berbayar = p.harga > 0;
    const tombol = [];
    if (berbayar) {
      const beli = p.store || p.linkBeli || linkBeliWhatsapp(p);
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
      const gambar = g.gambar || (p.galeri || []).map((x) => x.gambar).find(Boolean);
      wadah.append(bilah(), gambar
        ? el("img", { src: gambar, alt: "", loading: "lazy", width: "640", height: "480" })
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


  return { aksiProduk, elTombol, elHarga, elPeraga, elLabel };
}
