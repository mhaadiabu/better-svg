import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFile, unlink, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const execute = promisify(execFile);
const directory = fileURLToPath(new URL(".", import.meta.url));
const original = fileURLToPath(
  new URL("../svg/src/core/.benchmark-ids-original.ts", import.meta.url),
);
const output = resolve(directory, process.env.SVG_STAGE_DIRECTORY ?? ".cache/rotated-stages");
const originalAst = fileURLToPath(
  new URL("../svg/src/core/.benchmark-ast-original.ts", import.meta.url),
);
await mkdir(output, { recursive: true });
const { stdout } = await execute("git", [
  "show",
  `${process.env.SVG_STAGE_REFERENCE ?? "a4c3fb4"}:packages/svg/src/core/ids.ts`,
]);
const { stdout: ast } = await execute("git", [
  "show",
  `${process.env.SVG_STAGE_REFERENCE ?? "a4c3fb4"}:packages/svg/src/core/ast.ts`,
]);
await writeFile(originalAst, ast, { flag: "wx" });
await writeFile(original, stdout.replace('"./ast.js"', '"./.benchmark-ast-original.js"'), {
  flag: "wx",
});
try {
  const runs = Number(process.env.SVG_STAGE_RUNS ?? 4);
  if (!Number.isInteger(runs) || runs < 2 || runs > 10)
    throw new Error("SVG_STAGE_RUNS must be between 2 and 10");
  for (let repetition = 0; repetition < runs; repetition++) {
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
          SVG_AST_MODULE:
            variant === "original"
              ? "../svg/src/core/.benchmark-ast-original.ts"
              : "../svg/src/core/ast.ts",
          SVG_STAGE_OUTPUT: `${output}/${repetition}-${variant}.json`,
        },
      });
      console.log(`${repetition} ${variant}: ${result.stdout.length} output bytes; saved samples`);
    }
  }
} finally {
  await unlink(original);
  await unlink(originalAst);
}
