/* Penyimpanan data: Netlify Blobs di Netlify, folder lokal saat `npm run dev`.
   Keduanya punya antarmuka kecil yang sama. */
import { getStore } from "@netlify/blobs";
import { mkdir, readFile, writeFile, readdir, rm } from "node:fs/promises";
import path from "node:path";

function tokoLokal(folder) {
  const berkas = (k) => path.join(folder, encodeURIComponent(k));
  const meta = (k) => berkas(k) + ".__meta.json";
  return {
    async getJSON(k) {
      try { return JSON.parse(await readFile(berkas(k), "utf8")); } catch { return null; }
    },
    async setJSON(k, v) {
      await mkdir(folder, { recursive: true });
      await writeFile(berkas(k), JSON.stringify(v));
    },
    async getBinary(k) {
      try {
        const data = await readFile(berkas(k));
        let m = {};
        try { m = JSON.parse(await readFile(meta(k), "utf8")); } catch {}
        return { data, metadata: m };
      } catch { return null; }
    },
    async setBinary(k, data, metadata) {
      await mkdir(folder, { recursive: true });
      await writeFile(berkas(k), Buffer.from(data));
      await writeFile(meta(k), JSON.stringify(metadata || {}));
    },
    async list(prefix) {
      try {
        return (await readdir(folder))
          .filter((f) => !f.endsWith(".__meta.json"))
          .map(decodeURIComponent)
          .filter((k) => k.startsWith(prefix));
      } catch { return []; }
    },
    async delete(k) {
      await rm(berkas(k), { force: true });
      await rm(meta(k), { force: true });
    }
  };
}

function tokoNetlify(nama) {
  const s = getStore({ name: nama, consistency: "strong" });
  return {
    getJSON: (k) => s.get(k, { type: "json" }),
    setJSON: (k, v) => s.setJSON(k, v),
    async getBinary(k) {
      const r = await s.getWithMetadata(k, { type: "arrayBuffer" });
      return r ? { data: r.data, metadata: r.metadata || {} } : null;
    },
    setBinary: (k, data, metadata) => s.set(k, data, { metadata }),
    async list(prefix) {
      const { blobs } = await s.list({ prefix });
      return blobs.map((b) => b.key);
    },
    delete: (k) => s.delete(k)
  };
}

export function toko(nama) {
  const lokal = process.env.LOCAL_BLOBS_DIR;
  return lokal ? tokoLokal(path.join(lokal, nama)) : tokoNetlify(nama);
}
