import assert from "node:assert/strict";
import { build } from "vite";
import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { svgPlugin } from "../svg/dist/vite/plugin.js";
const root = new URL(".cache/sprite/", import.meta.url).pathname;
await writeFile(root + "entry.js", 'export {default as Icon} from "./art.svg?better-svg";');
for (const [index, base] of ["/", "/nested/", "./"].entries()) {
  await build({
    configFile: false,
    root,
    base,
    logLevel: "silent",
    plugins: [svgPlugin({ dirs: [], catalog: false, svgo: false, staticSprite: true })],
    build: {
      ssr: root + "entry.js",
      outDir: `ssr-${index}`,
      rollupOptions: { output: { entryFileNames: "entry.mjs" } },
    },
  });
  const { Icon } = await import(pathToFileURL(root + `ssr-${index}/entry.mjs`).href);
  const html = renderToString(React.createElement(Icon, { title: "SSR", width: 24, height: 24 }));
  const client = await build({
    configFile: false,
    root,
    base,
    logLevel: "silent",
    plugins: [svgPlugin({ dirs: [], catalog: false, svgo: false, staticSprite: true })],
    build: { write: false },
  });
  const clientCode = (Array.isArray(client) ? client : [client])
    .flatMap((result) => result.output)
    .filter((item) => item.type === "chunk")
    .map((item) => item.code)
    .join("");
  const serverHref = html.match(/href="([^"]+)"/)?.[1] ?? null;
  if (base === "./") {
    assert.equal(serverHref, null);
    assert(
      !(Array.isArray(client) ? client : [client])
        .flatMap((result) => result.output)
        .some((item) => item.type === "asset" && item.fileName.endsWith(".svg")),
    );
  } else {
    assert(serverHref);
    assert(clientCode.includes(serverHref.split("#")[0]));
  }
  console.log(
    JSON.stringify({
      base,
      href: html.match(/href="([^"]+)"/)?.[1] ?? null,
      htmlBytes: html.length,
    }),
  );
  if (index === 0) await writeFile(root + "real-ssr.json", JSON.stringify(html));
}
