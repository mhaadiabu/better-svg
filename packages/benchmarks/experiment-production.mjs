import { build, preview } from "vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = fileURLToPath(new URL(".cache/experiment-production", import.meta.url));
await build({
  configFile: false,
  root,
  build: {
    outDir,
    rollupOptions: { input: fileURLToPath(new URL("experiment.html", import.meta.url)) },
  },
});
const server = await preview({
  configFile: false,
  root,
  build: { outDir },
  preview: { host: "127.0.0.1", port: 4176, strictPort: true },
});
server.printUrls();
