import { readFileSync, writeFileSync } from "node:fs";
import { parseStandardLibrary } from "@docs-sdk-dev/blood";
import modules from "../data/modules.json" with { type: "json" };
import {
  library,
  anchorsFor,
  version,
  previous,
  examples,
  repo,
} from "./library.mjs";

const read = (path) => ({
  text: readFileSync(path, "utf8"),
  revision: version,
});
const write = (path, value) => writeFileSync(path, value + "\n");
const fence = (code) => ["```text", code, "```"].join("\n");
const { records } = await library.from.load({ read, scope: library.scope });
const links = new Map(),
  current = new Map(),
  search = [],
  lists = {};
const entries = records.map(({ id, title: label, data }) => {
  const href = "/std/" + id + "/";
  const { group: topic, description: desc } = modules.find((m) => m.id === id);
  const anchors = anchorsFor(data);
  lists[href] = data.symbols.map((row) => {
    const { name, kind, doc } = row;
    const anchor = anchors.get(name);
    links.set(name, href + "#" + anchor);
    current.set(name, row);
    search.push([name, kind, links.get(name), doc || row.sig]);
    return { label: name.slice(label.length + 1), anchor, kind };
  });
  return { label, topic, count: data.symbols.length, href, desc };
});

const guides = [];
function guide(label, desc, body, rows) {
  const id = label.toLowerCase();
  const href = "/" + id + "/";
  for (const row of rows)
    search.push([row.label, id, href + "#" + row.anchor, row.detail || desc]);
  guides.push({ label, desc, href, rows });
  write("content/pages/" + id + ".md", body);
}
const tests = examples(read("examples/main.blood").text);
const apiLink = (name) => {
  if (!links.has(name)) throw Error("Unknown symbol " + name);
  return "[`" + name + "`](" + links.get(name) + ")";
};
const demo = tests.map(({ name, title, code }) => ({
  label: title,
  kind: name.split(".")[1],
  anchor: title.toLowerCase().replaceAll(" ", "-"),
  detail: name,
  code,
}));
guide(
  "Examples",
  "Runnable tests for Blood " + version + ".",
  [
    "# Tested examples",
    "Run `blood new demo`, replace `demo/main.blood` with one of these tests and run `blood test` inside the project. All " +
      tests.length +
      " tests pass on Blood " +
      version +
      ".",
    ...demo.map((t) =>
      [
        "## " + t.label + " [#" + t.anchor + "]",
        apiLink(t.detail),
        fence(t.code),
      ].join("\n\n"),
    ),
  ].join("\n\n"),
  demo,
);

const old = new Map(
  parseStandardLibrary(read("data/history/" + previous + ".sig").text).map(
    (s) => [s.name, s],
  ),
);
const difference = (a, b, kind) =>
  [...a.values()]
    .filter((s) => !b.has(s.name))
    .map((s) => ({
      label: s.name,
      kind,
      anchor: kind + "-" + s.name.replaceAll(".", "-"),
      detail: s.sig,
    }));
const added = difference(current, old, "added"),
  removed = difference(old, current, "removed");
const summary =
  previous +
  " → " +
  version +
  " · " +
  added.length +
  " added, " +
  removed.length +
  " removed.";
const change = (row) =>
  [
    "### " + row.label + " [#" + row.anchor + "]",
    fence(row.detail),
    row.kind === "added"
      ? "[View declaration](" + links.get(row.label) + ")"
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
guide(
  "Changes",
  summary,
  [
    "# Release comparison",
    "Blood " + summary,
    "This comparison tracks names in the release indexes. Renames count as removals and additions. See the [release notes](" +
      repo +
      "/releases/tag/v" +
      version +
      ") for changes to behavior and signatures.",
    "## Added in " + version + " [#added-in-the-newer-index]",
    ...added.map(change),
    "## Only in " + previous + " [#only-in-the-older-index]",
    ...removed.map(change),
  ].join("\n\n"),
  [...added, ...removed],
);

const about = [
  [
    "Coverage",
    "The Blood " +
      version +
      " release index lists " +
      current.size.toLocaleString("en-US") +
      " named declarations in the standard library. The compiler supplies documentation, public fields and source paths. The reference groups these into " +
      entries.length +
      " pages and excludes implementation blocks, runtime internals and external packages.",
  ],
  [
    "Read offline",
    "Open the [Markdown catalogue](/content/catalog/index.md) or download the [full reference](/llms-full.txt). The [examples](/examples/) use the same compiler version. The [release comparison](/changes/) also reads the " +
      previous +
      " index.",
  ],
  [
    "Credits",
    "Built with [Docs SDK](https://docs-sdk.dev/) and the [Blood provider](https://www.npmjs.com/package/@docs-sdk-dev/blood). Blood signatures and comments © 2026 Anomaly, [MIT license](/blood-license.txt).",
  ],
].map(([label, detail]) => ({
  label,
  detail,
  kind: "",
  anchor: label.toLowerCase().replaceAll(" ", "-"),
}));
guide(
  "About",
  "Sources, scope and offline access.",
  [
    "# About this reference",
    "An independent guide to [Blood " +
      version +
      "](" +
      repo +
      "/releases/tag/v" +
      version +
      "). Blood is in pre-alpha. Check your compiler version before copying code.",
    ...about.map(
      (row) => "## " + row.label + " [#" + row.anchor + "]\n\n" + row.detail,
    ),
  ].join("\n\n"),
  about,
);
write(
  "content/pages/catalog.md",
  [
    "# Blood standard library",
    "Independent reference for Blood " + version + ".",
    ...entries.map(
      (m) =>
        "[" + m.label + "](" + m.href + ") — " + m.count + " names. " + m.desc,
    ),
  ].join("\n\n"),
);
write(
  "content/_catalog.json",
  JSON.stringify({ version, entries, lists, guides }),
);
write("public/search-library.json", JSON.stringify(search));
console.log(entries.length, "modules,", current.size, "declarations,", summary);
