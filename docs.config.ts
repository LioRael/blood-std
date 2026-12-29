import { library } from "./scripts/library.mjs";

import oldPages from "./data/redirects.json" with { type: "json" };

export default {
  redirects: Object.entries(oldPages).map(([slug, to]) => ({
    from: "/std/" + slug + "/",
    to,
  })),
  site: {
    title: "Blood Standard Library",
    agent: true,
    theme: {
      preset: "reference",
      tokens: { colors: { accent: { light: "#cf1d31", dark: "#ff6671" } } },
    },
  },
  collections: [library],
};
