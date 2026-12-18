import { build } from "vite";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { writeFile, unlink } from "node:fs/promises";
const original = new URL("../svg/src/core/.benchmark-ids-original.ts", import.meta.url);
await writeFile(original, execFileSync("git", ["show", "a4c3fb4:packages/svg/src/core/ids.ts"]), {
  flag: "wx",
});
try {
  const results = [];
  for (const variant of [".benchmark-ids-original", "ids"]) {
    const output = await build({
      configFile: false,
      logLevel: "silent",
      build: {
        write: false,
        minify: true,
        lib: {
          entry: new URL(`../svg/src/core/${variant}.ts`, import.meta.url).pathname,
          formats: ["es"],
        },
      },
    });
    const code = (Array.isArray(output) ? output : [output])
      .flatMap((result) => result.output)
      .filter((item) => item.type === "chunk")
      .map((item) => item.code)
      .join("");
    results.push({ variant, raw: Buffer.byteLength(code), gzip: gzipSync(code).length });
  }
  console.log(JSON.stringify(results, null, 2));
} finally {
  await unlink(original);
}
