import { createServer } from "vite";
import { performance } from "node:perf_hooks";
import { writeFile } from "node:fs/promises";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { summarize } from "./config.mjs";

const server = await createServer({ configFile: false, server: { middlewareMode: true } });
try {
  const { parseXmlSvg } = await server.ssrLoadModule("../svg/src/core/xml.ts");
  const { scopeParsedSvgIds } = await server.ssrLoadModule("../svg/src/core/ids.ts");
  const { createStaticSvg } = await server.ssrLoadModule("../svg/src/react-static.tsx");
  const { packSvgNode } = await server.ssrLoadModule("../svg/src/core/packed-svg.ts");
  const results = [];
  for (const count of [1, 24, 100, 1000]) {
    const paths = Array.from({ length: count }, (_, i) => `<path d="M${i} 0h10v10z"/>`).join("");
    const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="paint"><stop stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient><mask id="mask"><rect width="100" height="100" fill="white"/></mask></defs><g fill="url(#paint)" mask="url(#mask)">${paths}</g></svg>`;
    const parsed = parseXmlSvg(markup, true);
    if (!parsed) throw new Error("Invalid workload");
    const measure = (run) => {
      for (let i = 0; i < 30; i++) run(i);
      return summarize(
        Array.from({ length: 100 }, (_, i) => {
          const start = performance.now();
          run(i);
          return performance.now() - start;
        }),
      );
    };
    const Static = createStaticSvg(packSvgNode(parsed.node));
    const ssr = () => renderToString(React.createElement(Static, { title: "Artwork", width: 24 }));
    const html = ssr();
    if (!html.includes("<svg") || !html.includes("Artwork")) throw new Error("SSR failed");
    results.push({
      ssr: measure(ssr),
      htmlBytes: Buffer.byteLength(html),
      paths: count,
      parseSanitize: measure(() => parseXmlSvg(markup, true)),
      scope: measure((i) => scopeParsedSvgIds(parsed, `instance-${i}`)),
      scopeSerialize: measure((i) => scopeParsedSvgIds(parsed, `instance-${i}`).innerHTML),
    });
  }
  const output = { node: process.version, results };
  await writeFile(
    process.env.SVG_STAGE_OUTPUT ?? "/tmp/svg-stages.json",
    JSON.stringify(output, null, 2),
  );
  console.log(
    results.map(({ paths, ...stages }) => ({
      paths,
      ...Object.fromEntries(
        Object.entries(stages).map(([key, value]) => [key, value.median ?? value]),
      ),
    })),
  );
} finally {
  await server.close();
}
