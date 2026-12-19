import { build } from "vite";
import { profiles, cache } from "./config.mjs";
import { viteConfig } from "./vite.mjs";
import { cp } from "node:fs/promises";
for (const profile of profiles) {
  for (const contract of [false, true]) {
    const p = { ...profile, id: (contract ? "contracts-" : "") + profile.id };
    await build({ ...viteConfig(p), base: "./" });
    await cp(`${cache}/${p.id}/dist`, `${cache}/${process.env.VARIANT}/${p.id}/dist`, {
      recursive: true,
    });
  }
}
