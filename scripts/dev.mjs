/* Server lokal untuk mencoba situs + admin tanpa akun Netlify.
   Data disimpan di folder .data/ (bukan Netlify Blobs).

     npm install
     ADMIN_PASSWORD=rahasia npm run dev     -> http://localhost:8888
*/
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const akarProyek = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const folderPublik = path.join(akarProyek, "public");
process.env.LOCAL_BLOBS_DIR ||= path.join(akarProyek, ".data");
if (!process.env.ADMIN_PASSWORD) {
  process.env.ADMIN_PASSWORD = "admin";
  console.warn("ADMIN_PASSWORD tidak diatur, memakai \"admin\" (hanya untuk lokal).");
}
const { default: api } = await import("../netlify/functions/api.mjs");

const TIPE = {
  ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
  ".svg": "image/svg+xml", ".ico": "image/x-icon", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8"
};

async function statis(req, res) {
  const url = new URL(req.url, "http://lokal");
  let berkas = path.normalize(path.join(folderPublik, decodeURIComponent(url.pathname)));
  if (!berkas.startsWith(folderPublik)) { res.writeHead(403).end(); return; }
  try {
    if ((await stat(berkas)).isDirectory()) berkas = path.join(berkas, "index.html");
    const isi = await readFile(berkas);
    res.writeHead(200, { "content-type": TIPE[path.extname(berkas)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(isi);
  } catch {
    // sama seperti aturan redirect di netlify.toml
    if (/^\/produk\/[^/]+\/?$/.test(url.pathname)) {
      const isi = await readFile(path.join(folderPublik, "produk", "index.html"));
      res.writeHead(200, { "content-type": TIPE[".html"], "cache-control": "no-store" });
      res.end(isi);
      return;
    }
    if (!url.pathname.endsWith("/") && !path.extname(url.pathname)) {
      res.writeHead(301, { location: url.pathname + "/" }).end();
      return;
    }
    res.writeHead(404, { "content-type": "text/plain" }).end("404");
  }
}

const server = http.createServer(async (req, res) => {
  if (!req.url.startsWith("/api/")) return statis(req, res);
  const potongan = [];
  for await (const p of req) potongan.push(p);
  const body = Buffer.concat(potongan);
  const request = new Request(new URL(req.url, "http://" + req.headers.host), {
    method: req.method,
    headers: req.headers,
    body: ["GET", "HEAD"].includes(req.method) ? undefined : body
  });
  const r = await api(request, { ip: req.socket.remoteAddress });
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
});

const port = Number(process.env.PORT) || 8888;
server.listen(port, () => {
  console.log(`Situs : http://localhost:${port}/`);
  console.log(`Admin : http://localhost:${port}/dapur/`);
});
