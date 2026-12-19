import { cpus, platform } from "node:os";
import { execFileSync } from "node:child_process";
import { createServer } from "vite";
import { performance } from "node:perf_hooks";
import { writeFile } from "node:fs/promises";
import * as React from "react";
import { renderToString } from "react-dom/server";
import { summarize } from "./config.mjs";

const server = await createServer({ configFile: false, server: { middlewareMode: true } });
try {
  const { parseXmlSvg } = await server.ssrLoadModule("../svg/src/core/xml.ts");
  const { renderNode } = await server.ssrLoadModule(
    process.env.SVG_AST_MODULE ?? "../svg/src/core/ast.ts",
  );
  const { scopeParsedSvgIds } = await server.ssrLoadModule(
    process.env.SVG_IDS_MODULE ?? "../svg/src/core/ids.ts",
  );
  const { createStaticSvg } = await server.ssrLoadModule("./static-runtime.tsx");
  const { packSvgNode } = await server.ssrLoadModule("../svg/src/core/packed-svg.ts");
  const { scopeParsedSvgIds: referenceScope } = await server
    .ssrLoadModule("../svg/src/core/.benchmark-ids-original.ts")
    .catch(() => ({ scopeParsedSvgIds }));
  const results = [];
  const { buildStaticReactChildren } = await import("./static-codegen.mjs");
  for (const kind of ["zero", "sparse", "dense"]) {
    for (const count of [1, 24, 100, 1000]) {
      const paths = Array.from({ length: count }, (_, i) => `<path d="M${i} 0h10v10z"/>`).join("");
      let markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="paint"><stop stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient><mask id="mask"><rect width="100" height="100" fill="white"/></mask></defs><g fill="url(#paint)" mask="url(#mask)">${paths}</g></svg>`;
      if (kind === "zero")
        markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${paths}</svg>`;
      if (kind === "dense")
        markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${Array.from({ length: count }, (_, i) => `<g id="group-${i}" aria-labelledby="label-${i}"><title id="label-${i}">Shape</title><path id="path-${i}" d="M0 0h10v10z"/><use href="#path-${i}"/></g>`).join("")}</svg>`;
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
      const ssr = () =>
        renderToString(React.createElement(Static, { title: "Artwork", width: 24 }));
      const html = ssr();
      if (!html.includes("<svg") || !html.includes("Artwork")) throw new Error("SSR failed");
      const expected = referenceScope(parsed, "comparison");
      const actual = scopeParsedSvgIds(parsed, "comparison");
      if (
        JSON.stringify(expected.node) !== JSON.stringify(actual.node) ||
        expected.innerHTML !== actual.innerHTML
      )
        throw new Error("ID semantics differ");
      const generated = buildStaticReactChildren(parsed.node);
      const compiled = generated
        ? createStaticSvg(
            packSvgNode(parsed.node),
            new Function("createElement", `return ${generated}`)(React.createElement),
          )
        : null;
      const plainSsr = () => renderToString(React.createElement(Static, { width: 24 }));
      const compiledSsr = () => renderToString(React.createElement(compiled, { width: 24 }));
      if (
        compiled &&
        JSON.stringify(parseXmlSvg(compiledSsr(), false)?.node) !==
          JSON.stringify(parseXmlSvg(plainSsr(), false)?.node)
      )
        throw new Error("Compiled SSR differs");
      const coldInputs = Array.from({ length: 100 }, () => parseXmlSvg(markup, true));
      const firstUse = summarize(
        coldInputs.map((input, i) => {
          const start = performance.now();
          scopeParsedSvgIds(input, `cold-${i}`);
          return performance.now() - start;
        }),
      );
      const secondUse = summarize(
        coldInputs.map((input, i) => {
          const start = performance.now();
          scopeParsedSvgIds(input, `second-${i}`);
          return performance.now() - start;
        }),
      );
      results.push({
        kind,
        firstUse,
        secondUse,
        generatedBytes: generated?.length ?? null,
        plainSsr: measure(plainSsr),
        compiledSsr: compiled ? measure(compiledSsr) : null,
        ssr: measure(ssr),
        htmlBytes: Buffer.byteLength(html),
        paths: count,
        parseSanitize: measure(() => parseXmlSvg(markup, true)),
        scope: measure((i) => scopeParsedSvgIds(parsed, `instance-${i}`)),
        scopeSerialize: measure((i) => scopeParsedSvgIds(parsed, `instance-${i}`).innerHTML),
        serializeUncached: measure(() => renderNode(parsed.node)),
      });
    }
  }
  const output = {
    node: process.version,
    cpu: cpus()[0].model,
    platform: platform(),
    sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    variant: process.env.SVG_IDS_MODULE ?? "candidate",
    results,
  };
  await writeFile(
    process.env.SVG_STAGE_OUTPUT ?? "/tmp/svg-stages.json",
    JSON.stringify(output, null, 2),
  );
  console.log(
    results.map(({ paths, ...stages }) => ({
      paths,
      ...Object.fromEntries(
        Object.entries(stages).map(([key, value]) => [key, value?.median ?? value]),
      ),
    })),
  );
} finally {
  await server.close();
}
