import {
  bloodReference,
  bloodEntities,
  bloodAnchors,
} from "@docs-sdk-dev/blood";
import legacy from "../data/legacy-anchors.json" with { type: "json" };
import modules from "../data/modules.json" with { type: "json" };

import release from "../data/release.json" with { type: "json" };
export const { version, previous } = release;
export const input = "data/std.json";
export const repo = "https://github.com/anomalyco/blood";
export const source = repo + "/blob/v" + version + "/";
const sdk = bloodReference({ id: "std", scope: "std", input });

export function examples(text) {
  return text
    .trim()
    .split(/\n\n+/)
    .map((code) => ({
      code,
      title: code.match(/^test "(.+)"/)[1],
      name: code.match(/(std\.[\w.]+)\(/)[1],
    }));
}

// The site's original namespace groups keep std.Json in Core types and
// std.json at /std/json/. SDK anchors and entities follow the final grouping.
const from = {
  ...sdk.from,
  cache: {
    ...sdk.from.cache,
    version: "2",
    options: { input, modules, version },
  },
  async load(ctx) {
    const result = await sdk.from.load(ctx);
    const tests = examples((await ctx.read("examples/main.blood")).text);
    const samples = new Map(tests.map((test) => [test.name, test.code]));
    const groups = new Map(modules.map((m) => [m.label, []]));
    for (const { data } of result.records) {
      const group = groups.get(data.name) ?? groups.get("std");
      group.push(...data.symbols);
    }
    const priority = (name) =>
      name === "std.text.trim" ? 2 : Number(samples.has(name));
    const records = modules.map(({ label, id, description }) => {
      const symbols = groups.get(label);
      if (!symbols.length) throw Error("Empty group " + label);
      symbols.sort(
        (a, b) =>
          priority(b.name) - priority(a.name) ||
          a.name.localeCompare(b.name, "en"),
      );
      const page = {
        name: label,
        id,
        source: input,
        revision: result.records[0].data.revision,
        symbols,
      };
      const entities = bloodEntities(page, { scope: ctx.scope });
      const snippets = Object.fromEntries(
        symbols
          .filter((s) => samples.has(s.name))
          .map((s) => [s.name, samples.get(s.name)]),
      );
      return {
        id,
        title: label,
        source: input,
        entities,
        data: { ...page, entity: entities[0].id, description, snippets },
      };
    });
    return { ...result, records };
  },
};

// Keep bookmarks from the original site for case-sensitive pairs such as
// std.bytes.Hits and std.bytes.hits. Other identifiers are owned by the SDK.
export function anchorsFor(page) {
  const anchors = bloodAnchors(page);
  for (const name of anchors.keys())
    if (legacy[name]) anchors.set(name, legacy[name]);
  return anchors;
}

// Keep the SDK's full declaration rendering and intra-module links. Enrich
// each file footer with the tagged upstream source and any tested example.
const declarations = sdk.template.sections[0];
const template = {
  ...sdk.template,
  id: "stdlib-with-examples",
  sections: [
    {
      ...declarations,
      // The Reference layout styles its main article section as body.
      id: "body",
      async build(ctx) {
        const section = await declarations.build(ctx);
        let index = 0;
        const aliases = new Map();
        for (const [name, anchor] of bloodAnchors(ctx.data)) {
          if (legacy[name]) aliases.set(anchor, legacy[name]);
        }
        const markdown = section.markdown
          .replace(
            /([[(]#)(api-[\w-]+)(?=[\])])/g,
            (_, prefix, id) => prefix + (aliases.get(id) ?? id),
          )
          .replace(/^`(std\/[\w./-]+\.blood)`$/gm, (_, file) => {
            const row = ctx.data.symbols[index++];
            if (row.file !== file)
              throw Error("Unexpected source for " + row.name);
            const sample = ctx.data.snippets[row.name];
            const example = sample
              ? "**Example**\n\n```text\n" + sample + "\n```\n\n"
              : "";
            return example + "[Source ↗](" + source + file + ")";
          });
        if (index !== ctx.data.symbols.length)
          throw Error("Missing source in " + ctx.data.name);
        const intro =
          ctx.data.description +
          " " +
          ctx.data.symbols.length +
          " public names in Blood " +
          version +
          ".";
        return { ...section, markdown: intro + "\n\n" + markdown };
      },
    },
  ],
};
export const library = { ...sdk, from, template };
