import { createServer } from "vite";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { performance } from "node:perf_hooks";
import { writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { summarize } from "./config.mjs";
const server = await createServer({ configFile: false, server: { middlewareMode: true } });
try {
  const { createStaticSvg } = await server.ssrLoadModule("../svg/src/react-static.tsx");
  const { buildPackedSvg, buildStaticSvgContent } = await server.ssrLoadModule(
    "../svg/src/vite/precompile.ts",
  );
  const results = [];
  const measure = (run) => {
    for (let i = 0; i < 30; i++) run();
    return summarize(
      Array.from({ length: 100 }, () => {
        const start = performance.now();
        run();
        return performance.now() - start;
      }),
    );
  };
  for (const paths of [1, 24, 100, 1000]) {
    const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${Array.from({ length: paths }, (_, i) => `<path d="M${i} 0h10v10z"/>`).join("")}</svg>`;
    const packed = buildPackedSvg(markup, "fixture");
    const compiled = buildStaticSvgContent(markup, "fixture");
    const Plain = createStaticSvg(packed);
    const Compiled = createStaticSvg(packed, compiled);
    for (const props of [
      {},
      { title: "Artwork", desc: "Description" },
      { fill: "red", stroke: "blue" },
      { id: "caller", style: { opacity: 0.5 }, "aria-label": "Artwork" },
    ]) {
      if (
        renderToString(React.createElement(Plain, props)) !==
        renderToString(React.createElement(Compiled, props))
      )
        throw new Error("Compiled content semantics differ");
    }
    const operations = {
      coldPlain: () => renderToString(React.createElement(createStaticSvg(packed))),
      coldCompiled: () => renderToString(React.createElement(createStaticSvg(packed, compiled))),
      warmPlain: () => renderToString(React.createElement(Plain)),
      warmCompiled: () => renderToString(React.createElement(Compiled)),
    };
    const order = Object.entries(operations);
    if (process.env.SVG_COMPILED_REVERSE === "1") order.reverse();
    results.push({
      paths,
      ...Object.fromEntries(order.map(([name, operation]) => [name, measure(operation)])),
      plainGzip: gzipSync(JSON.stringify(packed)).length,
      compiledGzip: gzipSync(JSON.stringify([packed, compiled])).length,
    });
  }
  await writeFile(
    process.env.SVG_COMPILED_OUTPUT ?? "/tmp/svg-compiled-content.json",
    JSON.stringify(results, null, 2),
  );
  console.log(
    results.map(
      ({ paths, coldPlain, coldCompiled, warmPlain, warmCompiled, plainGzip, compiledGzip }) => ({
        paths,
        coldPlain: coldPlain.median,
        coldCompiled: coldCompiled.median,
        warmPlain: warmPlain.median,
        warmCompiled: warmCompiled.median,
        plainGzip,
        compiledGzip,
      }),
    ),
  );
} finally {
  await server.close();
}
