# Blood Standard Library

[![Verify reference](https://github.com/LioRael/blood-std/actions/workflows/verify.yml/badge.svg)](https://github.com/LioRael/blood-std/actions/workflows/verify.yml)

An independent, searchable reference for the [Blood](https://github.com/anomalyco/blood) standard library. Browse declarations by module, jump from a signature to its source, run examples, and compare public names across releases.

![The Blood reference browser showing std.text.trim and its test](.github/reference.png)

## Run locally

Install Node.js 22.12 or newer and npm. The checked-in [compiler snapshot](data/std.json) is sufficient to build the entire site.

```sh
npm ci
npm run check
npm run build
npm run preview
```

Open [std.text](http://127.0.0.1:4291/std/text/) and press `/` to search. Try [trim_view](http://127.0.0.1:4291/std/text/#api-text-trim_view), the [examples](http://127.0.0.1:4291/examples/) or the [release comparison](http://127.0.0.1:4291/changes/). Set `PORT` to use a different local port.

## How it works

- [@docs-sdk-dev/blood](https://www.npmjs.com/package/@docs-sdk-dev/blood) captures the release index, compiler comments, public fields and source paths. [The collection](scripts/library.mjs) uses the provider's declaration template, groups related types and preserves existing bookmarks.
- The [Reference theme](site/theme.tsx) uses the [module catalogue](data/modules.json) and [tested examples](examples/main.blood). Edit these inputs to change the site. The build regenerates the search index and supporting Markdown.
- [Changes](scripts/catalog.mjs) compares qualified names from the current snapshot and the [previous index](data/history). A rename counts as one removal and one addition. The comparison does not detect behavioral changes.
- `npm run build` checks API anchors, Markdown headings, search destinations and legacy redirects. Serve the contents of `dist/site` at the root of a static host. Markdown, `llms.txt`, `llms-full.txt` and `agent.json` are included.

## Refresh the reference

Install the Blood version pinned in [data/release.json](data/release.json). With `blood` on PATH, run `npm run capture` to reproduce the snapshot and `npm run test:examples` to check, test and lint the examples.

[Check Blood releases](https://github.com/LioRael/blood-std/actions/workflows/update.yml) checks for a newer stable release daily. It verifies the Linux archive against the digest from the upstream release, captures the new snapshot and runs the examples and documentation checks before proposing a pull request. Review the changes before merging. The workflow never merges an update automatically.

For a manual update, install the new compiler and run `npm run capture -- VERSION LINUX_SHA256`. Use a version without the leading `v` and the 64-character SHA-256 digest of the Linux x86-64 archive. Then run the example tests, checks and build. Previous signatures are retained under [data/history](data/history) and full snapshots remain in Git history.

## Credits and licensing

This community project is independent of Anomaly. The site code is available under the [MIT license](LICENSE). Blood signatures, compiler documentation and source-derived material retain [Anomaly's MIT license](public/blood-license.txt).
