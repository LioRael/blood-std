import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { readFile, stat, realpath } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
const types = {
  html: "text/html",
  js: "text/javascript",
  mjs: "text/javascript",
  css: "text/css",
  json: "application/json",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  md: "text/plain",
  txt: "text/plain",
  png: "image/png",
  wasm: "application/wasm",
};
const port = Number(process.env.PORT || 4291);
createServer(async (req, res) => {
  try {
    const base = await realpath(
      existsSync("dist/site") ? "dist/site" : "dist/bundled",
    );
    const url = new URL(req.url, "http://localhost");
    let file = await realpath(
      resolve(base, "." + decodeURIComponent(url.pathname)),
    );
    if (!file.startsWith(base + sep) && file !== base) throw Error();
    if ((await stat(file)).isDirectory()) {
      if (!url.pathname.endsWith("/")) {
        res.writeHead(308, {
          Location: "/" + url.pathname.replace(/^\/+/, "") + "/" + url.search,
        });
        res.end();
        return;
      }
      file += "/index.html";
    }
    const body = await readFile(file);
    res.writeHead(200, {
      "Content-Type":
        (types[extname(file).slice(1)] || "application/octet-stream") +
        "; charset=utf-8",
      "Cache-Control": "no-cache",
    });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}).listen(port, "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + port + "/"),
);
