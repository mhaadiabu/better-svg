import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { cache, summarize } from "./config.mjs";

const nodeFile = process.argv[2] ? resolve(process.argv[2]) : join(cache, "node.json");
const browserFile = process.argv[3] ? resolve(process.argv[3]) : join(cache, "browser.json");
const node = JSON.parse(await readFile(nodeFile, "utf8"));
const browser = JSON.parse(await readFile(browserFile, "utf8"));
if (node.environment.sourceCommit !== node.manifest.sourceCommit)
  throw new Error(
    "Node results were collected from a different commit than the benchmark preparation",
  );
if (browser.fixtureHash !== node.manifest.fixtureHash)
  throw new Error("Node and browser fixture hashes do not match");
if (browser.experimentHash !== node.manifest.experimentHash)
  throw new Error("Node and browser experiment hashes do not match");
for (const run of [...browser.runs, ...browser.contracts, ...(browser.coldRuns ?? [])])
  if (run.experimentHash !== node.manifest.experimentHash)
    throw new Error(`Stale browser document for ${run.profile}`);
const decimal = (value) => (typeof value === "number" ? value.toFixed(2) : "unsupported");
const isValid = (sample) =>
  sample.status === "ready" &&
  sample.rendered === sample.expected &&
  sample.updates === sample.expected &&
  sample.sizeMismatch === 0 &&
  sample.errors.length === 0;
const browserEnvironment = browser.runs[0]?.environment;
const browserName = /HeadlessChrome\//.test(browserEnvironment?.userAgent ?? "")
  ? "Headless Chromium"
  : "Chromium";
const lines = [
  "# React SVG benchmark pilot",
  "",
  `Library source commit: ${node.manifest.sourceCommit}.`,
  ...(node.manifest.betterSvg
    ? [
        `Better SVG published: ${node.manifest.betterSvg.published}. Workspace: ${node.manifest.betterSvg.workspace}.`,
      ]
    : []),
  `Fixture hash: ${node.manifest.fixtureHash}.`,
  `Environment: ${node.environment.cpu} on ${node.environment.platform}, ${node.environment.logicalCpus} logical CPUs, Node ${node.environment.node}.`,
  `Browser: ${browserName} ${browserEnvironment?.userAgent.match(/Chrome\/([\d.]+)/)?.[1] ?? "unknown"} at ${browserEnvironment?.viewport.width} × ${browserEnvironment?.viewport.height}${browser.collectedAt ? `, collected ${browser.collectedAt}` : ""}.`,
  "",
  "This is a local desktop pilot, not a universal ranking. Build sizes include the benchmark controller, React, and the browser hydration probe's react-dom/server import. Runtime URL profiles also emit separate SVG assets. Emitted deployment size is not the same as bytes fetched for one scenario. Timings do not include SVG package compilation or fixture generation. SVGR compilation and optimization run inside each Vite build and development transform. The unique-100 workload samples evenly across every timing input, including generated complex fixtures when present.",
  "",
  "## Production output and Node SSR",
  "",
  "| Profile | Emitted gzip bytes | Build median ms | Dev entry-ready median ms | Edit-transform median ms | SSR SVGs / 100 | Eligible SSR median ms |",
  "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
];
for (const profile of node.profiles)
  lines.push(
    `| ${profile.profile} | ${profile.totalBytes.gzip} | ${decimal(profile.buildMs.median)} | ${profile.dev.every((sample) => sample.status === "error") ? "FAILED" : decimal(profile.startupEntryMs.median)} | ${profile.dev.every((sample) => sample.status === "error") ? "FAILED" : decimal(profile.editTransformMs.median)} | ${profile.ssr.rendered} | ${decimal(profile.ssr.milliseconds.median)} |`,
  );
if (node.profiles[0]?.javascript) {
  lines.push(
    "",
    "## JavaScript delivery",
    "",
    "Gzip bytes include React, the page code, and the browser hydration probe. Initial bytes include every statically imported chunk. Emitted bytes also include deferred chunks. The sparse page uses one icon from the same discovery directory as the full matrix.",
    "",
    "| Profile | Full initial JS | Full emitted JS | One-icon initial JS | One-icon emitted JS |",
    "| --- | ---: | ---: | ---: | ---: |",
  );
  for (const profile of node.profiles)
    lines.push(
      `| ${profile.profile} | ${profile.javascript.initialGzip} | ${profile.javascript.totalGzip} | ${profile.sparseJavascript.initialGzip} | ${profile.sparseJavascript.totalGzip} |`,
    );
}
lines.push(
  "",
  "Node timing uses fresh Vite worker processes for development measurements. The filesystem cache is uncontrolled. Edit-transform timing explicitly invalidates the affected module after writing one generated SVG and waits for transformed output. It is not browser HMR, React update latency, or page reload latency. Build timing uses rotated adapter order in one Node process, so process and library import caches can be warm. SSR measures React serialization, not HTTP TTFB.",
  "",
  "## Browser warm remounts",
  "",
  "| Profile | Scenario | Valid warm samples | Ready median / p95 ms | Paint-opportunity median / p95 ms | Update commit median ms | Hydration commit median / p95 ms | Hydration errors | First-use ready ms | First-use resource entries / transferred responses / bytes | Warm median resource loads |",
  "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
);
const summaries = [];
const coldSummaries = [];
for (const run of browser.runs) {
  if (run.fixtureHash !== node.manifest.fixtureHash)
    throw new Error(`Stale browser document for ${run.profile}`);
  for (const scenario of run.scenarios) {
    const warm = scenario.samples.filter((sample) => sample.phase === "warm");
    const valid = warm.filter(isValid);
    const timing = (key) => summarize(valid.map((sample) => sample[key]));
    const hydration = valid.filter((sample) => typeof sample.hydrationCommitMs === "number");
    const hydrationTiming = summarize(hydration.map((sample) => sample.hydrationCommitMs));
    const hydrationErrorSamples = valid.filter(
      (sample) => (sample.hydrationErrors ?? []).length > 0,
    ).length;
    const ready = timing("readyMs"),
      paint = timing("paintOpportunityMs"),
      update = timing("updateCommitMs"),
      requests = timing("requests");
    const first = scenario.samples[0];
    const firstReadyMs = isValid(first) ? first.readyMs : null;
    summaries.push({
      profile: run.profile,
      scenario: scenario.scenario,
      valid: valid.length,
      total: warm.length,
      ready,
      paint,
      update,
      requests,
      hydration: hydrationTiming,
      hydrationErrorSamples,
      firstUse: {
        status: first.status,
        readyMs: firstReadyMs,
        resources: first.requests,
        transferredResponses: first.transferredResources,
        bytes: first.transferBytes,
      },
    });
    lines.push(
      `| ${run.profile} | ${scenario.scenario} | ${valid.length}/${warm.length} | ${decimal(ready.median)} / ${decimal(ready.p95)} | ${decimal(paint.median)} / ${decimal(paint.p95)} | ${decimal(update.median)} | ${hydration.length ? `${decimal(hydrationTiming.median)} / ${decimal(hydrationTiming.p95)}` : "n/a"} | ${hydrationErrorSamples} | ${firstReadyMs === null ? "invalid" : decimal(firstReadyMs)} | ${first.requests} / ${first.transferredResources ?? "n/a"} / ${first.transferBytes ?? "n/a"} | ${decimal(requests.median)} |`,
    );
  }
}
if (browser.coldRuns?.length) {
  lines.push(
    "",
    "## Document-cold first use",
    "",
    `Each document-cold row summarizes ${browser.coldRepetitions ?? "the recorded"} fresh documents with a new module graph and React root. HTTP, browser-process, and operating-system caches remain warm; these are not network-cold measurements. Each document contributes one first-use sample.`,
    "",
    "| Profile | Scenario | Valid cold samples | Cold ready median / p95 ms | Cold update median ms | Cold hydration median ms | Frame stalls / timeouts | Hydration errors |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  );
  const grouped = new Map();
  for (const run of browser.coldRuns) {
    for (const scenario of run.scenarios) {
      const key = `${run.profile}\u0000${scenario.scenario}`;
      if (!grouped.has(key))
        grouped.set(key, { profile: run.profile, scenario: scenario.scenario, samples: [] });
      grouped.get(key).samples.push(...scenario.samples);
    }
  }
  for (const { profile, scenario, samples } of grouped.values()) {
    const valid = samples.filter(isValid);
    const hydration = valid.filter((sample) => typeof sample.hydrationCommitMs === "number");
    const ready = summarize(valid.map((sample) => sample.readyMs));
    const update = summarize(valid.map((sample) => sample.updateCommitMs));
    const hydrationTiming = summarize(hydration.map((sample) => sample.hydrationCommitMs));
    const stalled = samples.filter((sample) => sample.status === "frame-stalled").length;
    const timeouts = samples.filter((sample) => sample.status === "timeout").length;
    const hydrationErrorSamples = valid.filter(
      (sample) => (sample.hydrationErrors ?? []).length > 0,
    ).length;
    coldSummaries.push({
      profile,
      scenario,
      valid: valid.length,
      total: samples.length,
      ready,
      update,
      hydration: hydrationTiming,
      stalled,
      timeouts,
      hydrationErrorSamples,
    });
    lines.push(
      `| ${profile} | ${scenario} | ${valid.length}/${samples.length} | ${decimal(ready.median)} / ${decimal(ready.p95)} | ${decimal(update.median)} | ${hydration.length ? decimal(hydrationTiming.median) : "n/a"} | ${stalled} / ${timeouts} | ${hydrationErrorSamples} |`,
    );
  }
}
lines.push(
  "",
  "The first sample and every failed sample remain in the raw JSON. A fresh document is required per profile and scenario to label the first sample library-cache-cold. Fresh runtime URL tokens avoid prior HTTP-cache hits; warm samples retain each library's normal request caching. Two animation frames measure a paint opportunity, not physical presentation. Opacity updates apply to the SVG for static adapters and Better SVG, and to the documented wrapper for react-svg. Memory readings and long tasks are diagnostics, not leak evidence.",
  "Resource loads count SVG Resource Timing entries, including cache hits and coalesced fetches. They are not necessarily separate network requests. Transferred-resource counts and transfer bytes remain in the raw data. Encoded body sizes can count a cached body more than once. The Resource Timing buffer is expanded to retain the repeated-icon workload. First-use resource counts are captured before the hydration probe, so hydration loads do not inflate them.",
  "Hydration timings measure a client hydrateRoot call on HTML produced with browser-side renderToString in the same benchmark origin. They are React hydration mechanics with available browser modules, not proof of Node SSR eligibility or server-rendered hydration. Profiles that cannot render the expected server HTML are marked n/a and use a client root instead. Recoverable hydration errors are counted separately from render and update validity.",
  "",
  "## Correctness observations",
  "",
  "Capability fixtures are built separately from the timing assets. They record computed paints, roles, descriptions, reference resolution, duplicate IDs, and external CSS behavior. These are observations, not a common-feature assertion that every library promises sanitization, caller-reference rewriting, or descendant paint overrides. Review the contract results before treating any optimization as compatible.",
  "",
  "## Coverage gaps",
  "",
  "The corpus includes catalog icons and two small repository assets, not a representative set of editor exports. This run does not measure real mobile devices, React Native, Astro SSR, Node-rendered hydration, bandwidth-limited HTTP delivery, GPU presentation, or browser engines not listed in the raw browser metadata. Do not extrapolate desktop timings to those environments. The static pre-render profile is opt-in and its bundle-size and rendering tradeoffs are visible in the tables above.",
  "",
);
const output = join(cache, "report.md");
await mkdir(cache, { recursive: true });
await writeFile(output, lines.join("\n"));
await writeFile(
  join(cache, "summary.json"),
  JSON.stringify(
    {
      environment: node.environment,
      browserEnvironment,
      versions: node.manifest.versions,
      betterSvg: node.manifest.betterSvg,
      svgrSvgo: node.manifest.svgrSvgo,
      profiles: node.profiles,
      browser: summaries,
      coldBrowser: coldSummaries,
      contracts: browser.contracts,
    },
    null,
    2,
  ),
);
console.log(`Saved ${output}`);
