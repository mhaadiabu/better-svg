import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
const root = process.cwd() + "/packages/benchmarks/.cache";
const server = createServer(async (req, res) => {
  try {
    let p = resolve(root, "." + decodeURIComponent(req.url.split("?")[0]));
    if (!p.startsWith(root + "/")) throw Error();
    if (req.url.split("?")[0].endsWith("/")) p += "/index.html";
    const b = await readFile(p);
    res.setHeader(
      "Content-Type",
      { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml" }[extname(p)] ||
        "application/octet-stream",
    );
    res.setHeader("Cache-Control", extname(p) === ".svg" ? "public, max-age=3600" : "no-store");
    res.end(b);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4190, "127.0.0.1");
const tabs = await fetch("http://127.0.0.1:9235/json").then((r) => r.json());
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0;
const pending = new Map();
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id) {
    const p = pending.get(m.id);
    pending.delete(m.id);
    if (m.error) p.reject(Error(JSON.stringify(m.error)));
    else p.resolve(m.result);
  }
});
const call = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
const evaluate = async (expression) => {
  const r = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
const profiles = (
  process.env.PROFILES ||
  "better-url,better-raw,better-precompiled,better-static,better-static-content"
).split(",");
const scenarios = (process.env.SCENARIOS || "repeated-1000,unique-100,sparse-complex-24").split(
  ",",
);
let seed = 719;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const results = [];
await call("Page.enable");
await call("Emulation.setDeviceMetricsOverride", {
  width: 1200,
  height: 720,
  deviceScaleFactor: 1,
  mobile: false,
});
for (let round = 0; round < Number(process.env.ROUNDS || 5); round++)
  for (const scenario of scenarios)
    for (const profile of [...profiles].sort(() => random() - 0.5))
      for (const variant of profile.startsWith("released-")
        ? ["original"]
        : round % 2
          ? ["candidate", "original"]
          : ["original", "candidate"]) {
        await call("Page.navigate", {
          url: `http://127.0.0.1:4190/${variant}/${process.env.CONTRACTS ? "contracts-" : ""}${profile}/dist/?r=${round}`,
        });
        for (let i = 0; i < 200; i++) {
          if (await evaluate("!!window.svgBenchmark")) break;
          await new Promise((r) => setTimeout(r, 25));
        }
        const trace = process.env.TRACE && round === 0;
        if (trace) {
          await call("Profiler.enable");
          await call("Profiler.start");
        }
        const expression = process.env.CONTRACTS
          ? "window.svgBenchmark.contracts()"
          : `window.svgBenchmark.runSuite(${JSON.stringify({ scenario, repetitions: Number(process.env.REPETITIONS ?? 1), warmups: Number(process.env.WARMUPS ?? 1) })})`;
        const data = await evaluate(
          process.env.COUNT_PROMISES
            ? `(async () => { let calls = 0; const original = Promise.prototype.then; Promise.prototype.then = function (...args) { calls++; return original.apply(this, args); }; try { const data = await ${expression}; return { ...data, promiseThenCalls: calls }; } finally { Promise.prototype.then = original; } })()`
            : expression,
        );

        if (trace) {
          const { profile: cpu } = await call("Profiler.stop");
          await writeFile(
            `/tmp/svg-${variant}-${profile}-${scenario}.cpuprofile`,
            JSON.stringify(cpu),
          );
        }
        results.push({ round, variant, scenario, profile, data });
        console.log(
          round,
          variant,
          profile,
          scenario,
          data.scenarios?.[0].samples.map((s) => Math.round(s.readyMs)) ?? "contracts",
        );
        await writeFile(
          process.env.OUTPUT || "/tmp/svg-paired.json",
          JSON.stringify({ seed: 719, results }, null, 2),
        );
      }
ws.close();
server.close();
