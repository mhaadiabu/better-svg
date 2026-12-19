import { build } from "vite";
import { profiles, cache } from "./config.mjs";
import { viteConfig } from "./vite.mjs";
import { cp, rm } from "node:fs/promises";
const variant = process.env.VARIANT;
if (variant !== "original" && variant !== "candidate")
  throw new Error("VARIANT must be original or candidate");

for (const profile of profiles) {
  for (const contract of [false, true]) {
    const p = { ...profile, id: (contract ? "contracts-" : "") + profile.id };
    await build({ ...viteConfig(p), base: "./" });
    const snapshot = `${cache}/${variant}/${p.id}/dist`;
    await rm(snapshot, { recursive: true, force: true });
    await cp(`${cache}/${p.id}/dist`, snapshot, {
      recursive: true,
    });
  }
}
