/* Kode yang dipakai bersama oleh halaman publik (beranda dan /tentang/). */
import { DEFAULT_CONFIG, rapikanConfig, urlAman } from "./default-config.mjs";

export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));

/* Membuat elemen. Teks selalu lewat textContent, link selalu lewat urlAman. */
export function el(tag, attr = {}, ...anak) {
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

export const ambil = (obj, jalur) => jalur.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

/* ---------- muat pengaturan ---------- */
export async function muatConfig() {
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

/* ---------- WhatsApp ---------- */
export function nomorWhatsapp(C) {
  let nomor = (C.kontak.whatsapp || "").replace(/\D/g, "");
  if (nomor.startsWith("0")) nomor = "62" + nomor.slice(1);
  return nomor;
}
export function linkWhatsapp(C, pesan = "") {
  const nomor = nomorWhatsapp(C);
  if (!nomor) return "";
  return "https://wa.me/" + nomor + (pesan ? "?text=" + encodeURIComponent(pesan) : "");
}

/* ---------- header menempel + tombol kembali ke atas ---------- */
export function pasangGulir() {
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
    if (!keAtas) return;
    const tampil = y > window.innerHeight * 1.2;
    keAtas.classList.toggle("tampil", tampil);
    keAtas.tabIndex = tampil ? 0 : -1;
    keAtas.setAttribute("aria-hidden", String(!tampil));
    progres.style.strokeDashoffset = String(KELILING * (1 - (maks > 0 ? Math.min(1, y / maks) : 0)));
  };
  window.addEventListener("scroll", () => { if (!menunggu) { menunggu = true; requestAnimationFrame(perbarui); } }, { passive: true });
  window.addEventListener("resize", perbarui);
  keAtas?.addEventListener("click", () => {
    const halus = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: halus ? "smooth" : "auto" });
    $(".logo").focus({ preventScroll: true });
  });
  perbarui();
}

/* ---------- isi yang sama di semua halaman ---------- */
export function isiUmum(C) {
  $$("[data-isi]").forEach((e) => {
    const v = ambil(C, e.dataset.isi);
    if (typeof v === "string") e.textContent = v;
  });
  const tahun = $("#tahun");
  if (tahun) tahun.textContent = new Date().getFullYear();
  // tautan ke halaman Tentang hanya tampil kalau halamannya dinyalakan
  $$("[data-tentang]").forEach((e) => { if (!C.tentang.tampil) e.remove(); });
}
