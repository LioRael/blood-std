import { captureBlood } from "@docs-sdk-dev/blood/capture";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import release from "../data/release.json" with { type: "json" };

const [next, linuxSha256] = process.argv.slice(2);
const version = next ?? release.version;
assert.match(version, /^\d+\.\d+\.\d+$/);
if (next) {
  assert.match(linuxSha256, /^[a-f0-9]{64}$/);
  assert(version.localeCompare(release.version, "en", { numeric: true }) > 0);
}
const capture = captureBlood({ stdlib: true, expectVersion: version });
assert.deepEqual(capture.unresolved, []);
const save = (file, value) =>
  writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
if (next) {
  const prior = JSON.parse(readFileSync("data/std.json", "utf8"));
  assert.equal(prior.compiler, release.version);
  writeFileSync(
    "data/history/" + prior.compiler + ".sig",
    prior.sigs.map((row) => row.sig).join("\n") + "\n",
  );
  save("data/release.json", { version, previous: prior.compiler, linuxSha256 });
}
save("data/std.json", capture);
console.log("Blood", version, capture.sigs.length, "declarations");
