import { cpSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
mkdirSync("public/models", { recursive: true });
cpSync("node_modules/@mediapipe/tasks-vision/wasm", "public/wasm", {
  recursive: true,
});
for (const part of ["face", "hand"]) {
  const name = part + "_landmarker",
    dest = "public/models/" + name + ".task";
  if (!existsSync(dest)) {
    execFileSync(
      "curl",
      [
        "--retry",
        "2",
        "-fsSL",
        "https://storage.googleapis.com/mediapipe-models/" +
          name +
          "/" +
          name +
          "/float16/1/" +
          name +
          ".task",
        "-o",
        dest + ".part",
      ],
      { stdio: "inherit" },
    );
    renameSync(dest + ".part", dest);
  }
}
import { build } from "esbuild";
await build({
  entryPoints: ["src/vision.ts"],
  bundle: true,
  format: "iife",
  minify: true,
  outfile: "public/vision.js",
});
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
const hashes = {
  face: "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff",
  hand: "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1",
};
for (const [part, hash] of Object.entries(hashes)) {
  const path = "public/models/" + part + "_landmarker.task";
  if (createHash("sha256").update(readFileSync(path)).digest("hex") !== hash)
    throw Error("Unexpected contents of " + path);
}
