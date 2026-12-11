/* API situs Buatin Dong (Netlify Functions v2).

   Publik
     GET  /api/config            pengaturan situs yang sedang tayang
     GET  /api/berkas/<kunci>    gambar yang diunggah dari admin

   Admin (header "Authorization: Bearer <token>")
     POST /api/masuk             { sandi } -> { token, kedaluwarsa }
     GET  /api/cek               cek token masih berlaku
     PUT  /api/config            simpan pengaturan (versi lama masuk riwayat)
     GET  /api/riwayat           daftar cadangan
     GET  /api/riwayat/<kunci>   isi satu cadangan
     POST /api/unggah            unggah gambar (body = isi file)

   Variabel lingkungan di Netlify:
     ADMIN_PASSWORD  wajib, kata sandi halaman admin
     ADMIN_SECRET    opsional, tambahan kunci tanda tangan token
*/
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { DEFAULT_CONFIG, rapikanConfig } from "../../public/default-config.mjs";
import { toko } from "../lib/penyimpanan.mjs";

const KUNCI_CONFIG = "config";
const MAKS_RIWAYAT = 30;
const MAKS_CONFIG = 512 * 1024;
const MAKS_GAMBAR = 2 * 1024 * 1024;
const UMUR_TOKEN = 12 * 60 * 60 * 1000;
const MAKS_GAGAL = 8;
const JEDA_GAGAL = 15 * 60 * 1000;
const TIPE_GAMBAR = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };

const json = (data, status = 200, header = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...header }
  });
const gagal = (status, pesan) => json({ error: pesan }, status);

const sha256 = (s) => createHash("sha256").update(s).digest();

function kunciToken() {
  return sha256("buatindong|" + process.env.ADMIN_PASSWORD + "|" + (process.env.ADMIN_SECRET || ""));
}
function buatToken() {
  const exp = Date.now() + UMUR_TOKEN;
  const sig = createHmac("sha256", kunciToken()).update("v1." + exp).digest("base64url");
  return { token: exp + "." + sig, kedaluwarsa: exp };
}
function tokenSah(req) {
  if (!process.env.ADMIN_PASSWORD) return false;
  const m = /^Bearer\s+(\d+)\.([\w-]+)$/.exec(req.headers.get("authorization") || "");
  if (!m || Number(m[1]) < Date.now()) return false;
  const harus = createHmac("sha256", kunciToken()).update("v1." + m[1]).digest();
  const dapat = Buffer.from(m[2], "base64url");
  return dapat.length === harus.length && timingSafeEqual(dapat, harus);
}

async function bacaBody(req, maks) {
  const panjang = Number(req.headers.get("content-length") || 0);
  if (panjang > maks) return null;
  const buf = await req.arrayBuffer();
  return buf.byteLength > maks ? null : buf;
}

async function ambilConfig() {
  const tersimpan = await toko("situs").getJSON(KUNCI_CONFIG);
  const hasil = rapikanConfig(tersimpan || DEFAULT_CONFIG);
  if (tersimpan && tersimpan._diperbarui) hasil._diperbarui = String(tersimpan._diperbarui);
  return hasil;
}

/* ---------- masuk + pembatas percobaan ---------- */
async function masuk(req, context) {
  if (!process.env.ADMIN_PASSWORD) {
    return gagal(503, "ADMIN_PASSWORD belum diatur di Netlify (Site configuration → Environment variables).");
  }
  const ip = context?.ip || req.headers.get("x-nf-client-connection-ip") || "lokal";
  const kunciIp = "gagal/" + sha256(ip).toString("hex").slice(0, 32);
  const t = toko("keamanan");
  const catatan = (await t.getJSON(kunciIp)) || { n: 0, sejak: Date.now() };
  if (Date.now() - catatan.sejak > JEDA_GAGAL) { catatan.n = 0; catatan.sejak = Date.now(); }
  if (catatan.n >= MAKS_GAGAL) {
    return gagal(429, "Terlalu banyak percobaan. Coba lagi 15 menit lagi.");
  }

  let sandi = "";
  try { sandi = String((await req.json()).sandi || ""); } catch {}
  const cocok = timingSafeEqual(sha256(sandi), sha256(process.env.ADMIN_PASSWORD));
  if (!cocok) {
    catatan.n += 1;
    await t.setJSON(kunciIp, catatan);
    await new Promise((r) => setTimeout(r, 600));
    return gagal(401, "Kata sandi salah.");
  }
  if (catatan.n) await t.delete(kunciIp);
  return json(buatToken());
}

/* ---------- simpan + riwayat ---------- */
async function simpanConfig(req) {
  const buf = await bacaBody(req, MAKS_CONFIG);
  if (!buf) return gagal(413, "Data terlalu besar.");
  let data;
  try { data = JSON.parse(Buffer.from(buf).toString("utf8")); } catch { return gagal(400, "Data bukan JSON yang sah."); }

  const t = toko("situs");
  const lama = await t.getJSON(KUNCI_CONFIG);
  if (lama) {
    // kunci = waktu dalam milidetik, diberi nol di depan supaya urut saat di-sort
    await t.setJSON("riwayat/" + String(Date.now()).padStart(15, "0"), lama);
    const daftar = (await t.list("riwayat/")).sort();
    for (const k of daftar.slice(0, Math.max(0, daftar.length - MAKS_RIWAYAT))) await t.delete(k);
  }
  const bersih = rapikanConfig(data);
  bersih._diperbarui = new Date().toISOString();
  await t.setJSON(KUNCI_CONFIG, bersih);
  return json({ ok: true, config: bersih });
}

async function daftarRiwayat() {
  const kunci = (await toko("situs").list("riwayat/")).sort().reverse();
  return json(kunci.map((k) => {
    const id = k.slice("riwayat/".length);
    return { kunci: id, waktu: new Date(Number(id)).toISOString() };
  }));
}

async function satuRiwayat(kunci) {
  if (!/^\d{1,15}$/.test(kunci)) return gagal(404, "Cadangan tidak ditemukan.");
  const data = await toko("situs").getJSON("riwayat/" + kunci);
  return data ? json(rapikanConfig(data)) : gagal(404, "Cadangan tidak ditemukan.");
}

/* ---------- gambar ---------- */
async function unggah(req) {
  const tipe = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const ext = TIPE_GAMBAR[tipe];
  if (!ext) return gagal(415, "Hanya gambar PNG, JPG, WEBP, atau GIF.");
  const buf = await bacaBody(req, MAKS_GAMBAR);
  if (!buf || !buf.byteLength) return gagal(413, "Gambar kosong atau lebih dari 2 MB.");
  const nama = (req.headers.get("x-nama-berkas") || "gambar").toLowerCase()
    .replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "gambar";
  const kunci = Date.now().toString(36) + "-" + randomBytes(3).toString("hex") + "-" + nama + "." + ext;
  await toko("berkas").setBinary(kunci, buf, { tipe });
  return json({ ok: true, url: "/api/berkas/" + kunci });
}

async function kirimBerkas(kunci) {
  if (!/^[a-z0-9.-]+$/.test(kunci)) return gagal(404, "Tidak ada.");
  const r = await toko("berkas").getBinary(kunci);
  if (!r) return gagal(404, "Tidak ada.");
  return new Response(r.data, {
    headers: {
      "content-type": TIPE_GAMBAR[r.metadata.tipe] ? r.metadata.tipe : "application/octet-stream",
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff"
    }
  });
}

/* ---------- router ---------- */
export default async function handler(req, context) {
  const { pathname } = new URL(req.url);
  const jalur = pathname.replace(/^\/api\/?/, "").replace(/\/+$/, "");
  const metode = req.method.toUpperCase();

  try {
    if (jalur === "config" && metode === "GET") {
      return json(await ambilConfig(), 200, { "cache-control": "public, max-age=0, must-revalidate" });
    }
    if (jalur.startsWith("berkas/") && metode === "GET") return kirimBerkas(jalur.slice(7));
    if (jalur === "masuk" && metode === "POST") return masuk(req, context);

    // semua di bawah ini khusus admin
    const butuhAdmin = ["cek", "config", "riwayat", "unggah"].includes(jalur.split("/")[0]);
    if (!butuhAdmin) return gagal(404, "Tidak ada.");
    if (!tokenSah(req)) return gagal(401, "Sesi habis atau belum masuk.");

    if (jalur === "cek" && metode === "GET") return json({ ok: true });
    if (jalur === "config" && metode === "PUT") return simpanConfig(req);
    if (jalur === "riwayat" && metode === "GET") return daftarRiwayat();
    if (jalur.startsWith("riwayat/") && metode === "GET") return satuRiwayat(jalur.slice(8));
    if (jalur === "unggah" && metode === "POST") return unggah(req);
    return gagal(405, "Metode tidak didukung.");
  } catch (e) {
    console.error(e);
    return gagal(500, "Terjadi kesalahan di server.");
  }
}

export const config = { path: "/api/*" };
