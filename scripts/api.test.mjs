/* Uji API dengan penyimpanan lokal sementara: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const folder = await mkdtemp(path.join(tmpdir(), "buatindong-uji-"));
process.env.LOCAL_BLOBS_DIR = folder;
process.env.ADMIN_PASSWORD = "sandi-uji";
const { default: api } = await import("../netlify/functions/api.mjs");

const panggil = (jalur, opsi = {}, ip = "1.2.3.4") =>
  api(new Request("http://lokal/api/" + jalur, opsi), { ip });

async function masuk() {
  const r = await panggil("masuk", { method: "POST", body: JSON.stringify({ sandi: "sandi-uji" }) });
  assert.equal(r.status, 200);
  return (await r.json()).token;
}

test("config publik berisi bawaan", async () => {
  const r = await panggil("config");
  assert.equal(r.status, 200);
  const c = await r.json();
  assert.equal(c.produk.length, 3);
  assert.equal(c.produk[0].harga, 0);
});

test("simpan tanpa token ditolak", async () => {
  const r = await panggil("config", { method: "PUT", body: "{}" });
  assert.equal(r.status, 401);
});

test("token palsu ditolak", async () => {
  const r = await panggil("cek", { headers: { authorization: "Bearer 99999999999999.AAAA" } });
  assert.equal(r.status, 401);
});

test("sandi salah ditolak lalu dibatasi", async () => {
  for (let i = 0; i < 8; i++) {
    const r = await panggil("masuk", { method: "POST", body: JSON.stringify({ sandi: "salah" }) }, "9.9.9.9");
    assert.equal(r.status, 401);
  }
  const r = await panggil("masuk", { method: "POST", body: JSON.stringify({ sandi: "sandi-uji" }) }, "9.9.9.9");
  assert.equal(r.status, 429);
});

test("simpan, rapikan, riwayat", async () => {
  const token = await masuk();
  const auth = { authorization: "Bearer " + token };
  const c = await (await panggil("config")).json();
  c.produk[0].harga = "Rp 49.000";
  c.produk[0].hargaCoret = 79000;
  c.produk[0].linkBeli = "javascript:alert(1)";
  c.produk.push({ nama: "Template Rekap Pajak", harga: 25000 });
  c.kunciAsing = "dibuang";

  let r = await panggil("config", { method: "PUT", headers: auth, body: JSON.stringify(c) });
  assert.equal(r.status, 200);
  r = await panggil("config", { method: "PUT", headers: auth, body: JSON.stringify(c) });
  assert.equal(r.status, 200);

  const baru = await (await panggil("config")).json();
  assert.equal(baru.produk[0].harga, 49000);
  assert.equal(baru.produk[0].linkBeli, "");
  assert.equal(baru.produk[3].id, "template-rekap-pajak");
  assert.equal(baru.produk[3].peraga.tipe, "gambar");
  assert.equal(baru.kunciAsing, undefined);
  assert.ok(baru._diperbarui);

  const riwayat = await (await panggil("riwayat", { headers: auth })).json();
  assert.equal(riwayat.length, 1);
  const satu = await panggil("riwayat/" + riwayat[0].kunci, { headers: auth });
  assert.equal(satu.status, 200);
});

test("unggah gambar dan ambil kembali", async () => {
  const token = await masuk();
  const png = Buffer.from("89504e470d0a1a0a", "hex");
  let r = await panggil("unggah", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "image/png", "x-nama-berkas": "QRIS Saya.png" }, body: png });
  assert.equal(r.status, 200);
  const { url } = await r.json();
  assert.match(url, /^\/api\/berkas\/[a-z0-9-]+-qris-saya\.png$/);
  r = await panggil(url.slice(5));
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("content-type"), "image/png");

  r = await panggil("unggah", { method: "POST", headers: { authorization: "Bearer " + token, "content-type": "image/svg+xml" }, body: "<svg/>" });
  assert.equal(r.status, 415);
});

test.after(() => rm(folder, { recursive: true, force: true }));
