import { build } from "vite";
import { profiles, cache } from "./config.mjs";
import { viteConfig } from "./vite.mjs";
import { fileURLToPath } from "node:url";
import { cp, rm } from "node:fs/promises";
const variant = process.env.VARIANT;
if (!["original", "candidate", "eager"].includes(variant))
  throw new Error("VARIANT must be original, candidate or eager");

for (const profile of profiles) {
  for (const contract of [false, true]) {
    const p = { ...profile, id: (contract ? "contracts-" : "") + profile.id };
    const config = viteConfig(p);
    let patchedPresentation = variant !== "eager";
    if (variant === "eager")
      config.plugins.push({
        name: "benchmark-eager-presentation-ablation",
        enforce: "pre",
        transform(code, id) {
          if (id !== fileURLToPath(new URL("../svg/dist/core/presentation.js", import.meta.url)))
            return;
          patchedPresentation = true;
          for (const [before, after] of [
            ["let rendered;", "const rendered = new WeakMap();"],
            ["rendered?.get(node)", "rendered.get(node)"],
            ["(rendered ??= new WeakMap()).set", "rendered.set"],
          ]) {
            if (code.split(before).length !== 2)
              throw new Error(`Missing presentation ablation input: ${before}`);
            code = code.replace(before, after);
          }
          return code;
        },
      });
    await build({ ...config, base: "./" });
    if (!patchedPresentation)
      throw new Error("Presentation ablation did not match an input module");
    const snapshot = `${cache}/${variant}/${p.id}/dist`;
    await rm(snapshot, { recursive: true, force: true });
    await cp(`${cache}/${p.id}/dist`, snapshot, {
      recursive: true,
    });
  }
}
