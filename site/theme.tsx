import { defineTheme } from "@docs-sdk-dev/solid/theme";
import catalog from "../content/_catalog.json";
const modules = catalog.entries.map(({ label, topic: group, count, href }) => ({
  label,
  group,
  count,
  href,
}));
const links = catalog.guides.map(({ label, href }) => ({ label, href }));
export default defineTheme({
  reference({ route }) {
    const guide = catalog.guides.find((g) => g.href === route);
    const page = guide ?? catalog.entries.find((m) => m.href === route);
    const rows = guide?.rows ?? catalog.lists[route];
    return {
      brand: "Blood",
      home: "/std/text/",
      logo: "/drop.svg",
      caption: "Standard library",
      version: catalog.version,
      links,
      modules,
      repository: {
        label: "GitHub",
        href:
          "https://github.com/anomalyco/blood/tree/v" +
          catalog.version +
          "/std",
      },
      title: page?.label,
      description: page?.desc,
      kind: guide
        ? guide.label === "Changes"
          ? "changes"
          : "guide"
        : page
          ? "module"
          : undefined,
      filterLabel: guide
        ? "Filter " + guide.label.toLowerCase()
        : "Filter symbols",
      entries: rows?.map(({ label, anchor, kind }) => ({
        label,
        anchor,
        detail: kind,
        tone: kind === "added" || kind === "removed" ? kind : undefined,
      })),
      searchLabel: "Search library",
      searchIndex: {
        url: "/search-library.json",
        placeholder: "Search symbols, descriptions and examples…",
        suggestions: [
          "std.text.trim",
          "std.time.parse_rfc3339",
          "std.json.encode",
          "std.path.join",
          "std.url.encode_component",
          "std.num.parse_u64",
        ],
      },
      keywords:
        "fn test const assert struct enum service trait type let move mut pub fails needs requires str bool u8 u16 u32 u64 u128 i8 i16 i32 i64 i128 f32 f64".split(
          " ",
        ),
    };
  },
});
