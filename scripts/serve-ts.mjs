// Serves the site's own TypeScript to a browser with the types stripped, so the still pictures
// come from exactly the code the live stage runs. No bundler.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { stripTypeScriptTypes } from "node:module";

export const ROOT = path.resolve(import.meta.dirname, "..");
export function serve(page, port = 0) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const send = (type, body) => res.writeHead(200, { "content-type": type, "cache-control": "no-store" }).end(body);
    if (url === "/") return send("text/html", page);
    const base = path.join(ROOT, url);
    const file = [base, `${base}.ts`].find((f) => f.startsWith(ROOT + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) return res.writeHead(404).end();
    if (file.endsWith(".json")) return send("text/javascript", `export default ${fs.readFileSync(file, "utf8")}`);
    if (!file.endsWith(".ts")) return send(file.endsWith(".woff2") ? "font/woff2" : "application/octet-stream", fs.readFileSync(file));
    // An import can name only .ts files and .json data here, so "@/x" is simply "/x".
    send("text/javascript", stripTypeScriptTypes(fs.readFileSync(file, "utf8")).replace(/(from\s+")@\//g, "$1/"));
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok({ port: server.address().port, close: () => server.close() })));
}
