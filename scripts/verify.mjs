import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { library, anchorsFor, input, version } from "./library.mjs";
import redirects from "../data/redirects.json" with { type: "json" };
import legacy from "../data/legacy-anchors.json" with { type: "json" };

const read = (path) => ({
  text: readFileSync(path, "utf8"),
  revision: version,
});
const snapshot = JSON.parse(read(input).text);
assert.equal(snapshot.compiler, version);
assert.deepEqual(snapshot.unresolved, []);
const { records } = await library.from.load({ scope: library.scope, read });
const targets = new Map();
const pages = new Map();
function page(path) {
  const html = read("dist/site" + path + "index.html").text;
  assert(html.includes("data-docs-reference"), path);
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  pages.set(path, ids);
  return { html, ids };
}
for (const { data, id } of records) {
  const path = "/std/" + id + "/";
  const { html, ids } = page(path);
  const md = read("dist/site/content" + path + "index.md").text;
  const names = new Set(
    [...md.matchAll(/^## (.+)$/gm)].map((m) => m[1].replaceAll("\\_", "_")),
  );
  assert.equal(
    [...html.matchAll(/<h2 id="api-/g)].length,
    data.symbols.length,
    path,
  );
  for (const [name, anchor] of anchorsFor(data)) {
    assert(ids.has(anchor), path + "#" + anchor);
    assert(names.has(name), name);
    targets.set(name, path + "#" + anchor);
  }
}
assert.equal(targets.size, snapshot.sigs.length);
assert.equal(new Set(targets.values()).size, targets.size);
for (const [name, id] of Object.entries(legacy))
  assert(targets.get(name)?.endsWith("#" + id), name);
for (const path of ["/", "/examples/", "/changes/", "/about/", "/catalog/"])
  page(path);
const search = JSON.parse(read("public/search-library.json").text);
for (const [name, , url] of search) {
  const [path, anchor] = url.split("#");
  assert(pages.get(path)?.has(anchor), url);
  if (path.startsWith("/std/")) assert.equal(targets.get(name), url);
}
assert.equal(
  search.filter((s) => s[2].startsWith("/std/")).length,
  targets.size,
);
for (const [slug, path] of Object.entries(redirects)) {
  assert(
    read("dist/site/std/" + slug + "/index.html").text.includes(
      'href="' + path + '"',
    ),
    slug,
  );
}
console.log(
  "Verified",
  targets.size,
  "API anchors and Markdown headings,",
  search.length,
  "search results and",
  Object.keys(redirects).length,
  "redirects.",
);
