/* Halaman /tentang/: sedikit info + tombol WhatsApp. Isi diatur dari admin (tab Tentang). */
import { urlAman } from "./default-config.mjs";
import { $, el, muatConfig, linkWhatsapp, pasangGulir, isiUmum } from "./umum.mjs";

pasangGulir();
const C = await muatConfig();
const T = C.tentang;
isiUmum(C);

document.title = "Tentang — " + C.situs.nama;
if (!(C.donasi.trakteer || C.donasi.qrisGambar)) document.querySelectorAll("[data-donasi]").forEach((e) => e.remove());

if (!T.tampil) {
  // halaman dimatikan dari admin
  const sec = $(".tentang .wadah");
  sec.textContent = "";
  sec.append(el("div", {},
    el("h1", { text: "Halaman ini belum tersedia." }),
    el("p", { class: "peran" }, el("a", { href: "/", text: "Kembali ke beranda" }))));
} else {
  /* foto atau inisial */
  const nama = T.panggilan.trim();
  $("#keterangan-foto").textContent = nama;
  if (!nama) $("#keterangan-foto").remove();
  if (T.foto) {
    $("#inisial").replaceWith(el("img", { src: T.foto, alt: "", width: "320", height: "320" }));
    $("#foto").removeAttribute("aria-hidden");
    $("#foto img").alt = nama ? "Foto " + nama : "Foto pemilik " + C.situs.nama;
  } else {
    $("#inisial").textContent = (nama || C.situs.nama || "B").trim().charAt(0).toUpperCase();
  }

  /* cerita: paragraf dipisah baris kosong */
  T.cerita.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean)
    .forEach((p) => $("#cerita").append(el("p", { text: p })));

  T.keahlian.split(",").map((s) => s.trim()).filter(Boolean)
    .forEach((k) => $("#keahlian").append(el("li", { text: k })));
  if (!$("#keahlian").children.length) $("#keahlian").remove();

  const jumlah = C.produk.filter((p) => p.tampil).length;
  if (jumlah) {
    $("#fakta").append(el("a", { href: "/#produk", text: jumlah + " alat sudah dibuatin" }), " dan bisa langsung dipakai.");
  } else $("#fakta").remove();

  /* kontak: WhatsApp kalau ada nomornya, kalau tidak ke papan request */
  const aksi = $("#aksi-kontak");
  const wa = linkWhatsapp(C, T.pesanWhatsapp);
  if (wa) {
    const a = el("a", { class: "tombol tombol-utama", href: wa, target: "_blank", rel: "noopener" });
    const ikon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    ikon.setAttribute("viewBox", "0 0 24 24"); ikon.setAttribute("fill", "none"); ikon.setAttribute("stroke", "currentColor");
    ikon.setAttribute("stroke-width", "2"); ikon.setAttribute("stroke-linejoin", "round"); ikon.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M4 20l1.4-4.2A8 8 0 1 1 8.6 19z");
    ikon.append(path);
    a.append(ikon, T.teksWhatsapp || "Chat di WhatsApp");
    aksi.append(a);
  } else {
    $('[data-isi="tentang.catatanBalas"]').remove();
  }
  if (C.papan.tampil) aksi.append(el("a", { class: "tombol" + (wa ? "" : " tombol-utama"), href: "/#papan", text: "Tulis di papan request" }));
  if (!aksi.children.length) $("#kontak").remove();

  const tautan = T.tautan.filter((t) => t.label && urlAman(t.url));
  if (tautan.length && $("#tautan-lain")) {
    tautan.forEach((t) => {
      const a = el("a", { href: t.url, text: t.label });
      if (!/^[#/]/.test(t.url)) { a.target = "_blank"; a.rel = "noopener"; }
      $("#tautan-lain").append(el("li", {}, a));
    });
    $("#tautan-lain").hidden = false;
  }
}

document.getElementById("isi").setAttribute("aria-busy", "false");
