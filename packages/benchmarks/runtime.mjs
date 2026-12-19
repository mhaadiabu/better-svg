import { createServer as createVite } from "vite";
import { performance } from "node:perf_hooks";
import { createRequire } from "node:module";
const { ref, shallowRef } = createRequire(new URL("../svg/package.json", import.meta.url))("vue");
const server = await createVite({ configFile: false, server: { middlewareMode: true } });
try {
  const { parseXmlSvg } = await server.ssrLoadModule("../svg/src/core/xml.ts");
  const { renderNode } = await server.ssrLoadModule("../svg/src/core/ast.ts");
  const { resolveMarkup } = await server.ssrLoadModule("../svg/src/core/resolve.ts");
  const { clearSvgCache } = await server.ssrLoadModule("../svg/src/core/cache.ts");
  const { proxy } = await import(
    createRequire(new URL("../svg/package.json", import.meta.url)).resolve("svelte/internal/client")
  );
  const results = [];
  for (const paths of [1, 1000]) {
    const markup = `<svg>${'<path d="M0 0h10v10z"/>'.repeat(paths)}</svg>`;
    const parsed = parseXmlSvg(markup, true);
    const measure = (run) => {
      for (let i = 0; i < 20; i++) run();
      const samples = Array.from({ length: 100 }, () => {
        const start = performance.now();
        run();
        return performance.now() - start;
      });
      return { median: [...samples].sort((a, b) => a - b)[50], samples };
    };
    const deep = ref({ status: "ready", content: parsed });
    const shallow = shallowRef({ status: "ready", content: parsed });
    const data = "data:image/svg+xml," + encodeURIComponent(markup);
    clearSvgCache();
    let decodes = 0;
    const original = globalThis.decodeURIComponent;
    globalThis.decodeURIComponent = (value) => {
      decodes++;
      return original(value);
    };
    const start = performance.now();
    for (let i = 0; i < 500; i++)
      await resolveMarkup(data, { signal: new AbortController().signal, cache: true });
    const dataMs = performance.now() - start;
    globalThis.decodeURIComponent = original;
    const svelteDeep = proxy({ status: "ready", content: parsed });
    results.push({
      svelteDeep: measure(() => renderNode(svelteDeep.content.node)),
      svelteRaw: measure(() => renderNode(parsed.node)),
      paths,
      deep: measure(() => renderNode(deep.value.content.node)),
      shallow: measure(() => renderNode(shallow.value.content.node)),
      dataMs,
      decodes,
    });
  }
  const { createServer } = await import("node:http");
  let requests = 0;
  const http = createServer((request, response) => {
    requests++;
    response.setHeader(
      "Cache-Control",
      request.url.includes("private") ? "private" : "public, max-age=3600",
    );
    setTimeout(() => response.end("<svg><path/></svg>"), 10);
  });
  await new Promise((resolve) => http.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${http.address().port}`;
  const network = [];
  try {
    for (const kind of ["public", "private"]) {
      clearSvgCache();
      const before = requests;
      const start = performance.now();
      await Promise.all(
        Array.from({ length: 10 }, () =>
          resolveMarkup(`${base}/${kind}`, { signal: new AbortController().signal, cache: true }),
        ),
      );
      const coldMs = performance.now() - start;
      const coldRequests = requests - before;
      const warm = performance.now();
      await resolveMarkup(`${base}/${kind}`, { signal: new AbortController().signal, cache: true });
      network.push({
        kind,
        coldMs,
        warmMs: performance.now() - warm,
        coldRequests,
        warmRequests: requests - before - coldRequests,
      });
    }
    const first = new AbortController();
    const a = resolveMarkup(`${base}/cancel`, { signal: first.signal, cache: true }).catch(
      (error) => error.name,
    );
    const b = resolveMarkup(`${base}/cancel`, {
      signal: new AbortController().signal,
      cache: true,
    });
    first.abort();
    if ((await a) !== "AbortError" || (await b) !== "<svg><path/></svg>")
      throw new Error("Cancellation isolation failed");
  } finally {
    await new Promise((resolve) => http.close(resolve));
  }
  clearSvgCache();
  const data = "data:image/svg+xml," + encodeURIComponent("<svg><path/></svg>");
  const originalDecode = globalThis.decodeURIComponent;
  let decodeCount = 0;
  globalThis.decodeURIComponent = (value) => {
    decodeCount++;
    return originalDecode(value);
  };
  const resolveData = (cache = true, source = data) =>
    resolveMarkup(source, { signal: new AbortController().signal, cache });
  try {
    await resolveData();
    await resolveData();
    if (decodeCount !== 1) throw new Error("Data cache hit failed");
    await resolveData(false);
    await resolveData(false);
    if (decodeCount !== 3) throw new Error("Cache bypass failed");
    clearSvgCache();
    await resolveData();
    if (decodeCount !== 4) throw new Error("Cache clear failed");
    for (let index = 0; index < 501; index++)
      await resolveData(
        true,
        "data:image/svg+xml," + encodeURIComponent(`<svg data-index="${index}"/>`),
      );
    await resolveData();
    if (decodeCount !== 506) throw new Error("Bounded eviction failed");
  } finally {
    globalThis.decodeURIComponent = originalDecode;
  }
  console.log(
    JSON.stringify({
      results,
      network,
      cancellation: true,
      dataCache: { hit: true, bypass: true, clear: true, eviction: true, decodeCount },
    }),
  );
} finally {
  await server.close();
}
