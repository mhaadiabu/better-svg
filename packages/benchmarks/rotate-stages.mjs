import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFile, unlink, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const execute = promisify(execFile);
const directory = fileURLToPath(new URL(".", import.meta.url));
const original = fileURLToPath(
  new URL("../svg/src/core/.benchmark-ids-original.ts", import.meta.url),
);
const output = fileURLToPath(new URL(".cache/rotated-stages/", import.meta.url));
await mkdir(output, { recursive: true });
const { stdout } = await execute("git", ["show", "a4c3fb4:packages/svg/src/core/ids.ts"]);
await writeFile(original, stdout, { flag: "wx" });
try {
  for (let repetition = 0; repetition < 4; repetition++) {
    for (const variant of repetition % 2 ? ["candidate", "original"] : ["original", "candidate"]) {
      const result = await execute(process.execPath, ["stages.mjs"], {
        cwd: directory,
        maxBuffer: 4 * 1024 * 1024,
        env: {
          ...process.env,
          NODE_ENV: "production",
          SVG_IDS_MODULE:
            variant === "original"
              ? "../svg/src/core/.benchmark-ids-original.ts"
              : "../svg/src/core/ids.ts",
          SVG_STAGE_OUTPUT: `${output}/${repetition}-${variant}.json`,
        },
      });
      console.log(`${repetition} ${variant}: ${result.stdout.length} output bytes; saved samples`);
    }
  }
} finally {
  await unlink(original);
}
