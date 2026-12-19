# SVG workflow benchmarks

This private workspace compares React SVG workflows before changing Better SVG's
optimizer. It does not change the published package or enable optimization by
default. It uses Node scripts, Vite, and an actual browser, not a new test framework.

The [November 13 pilot](baselines/2026-11-13/README.md) contains findings, raw
measurements, and the generated report. It is a decision aid, not a leaderboard.
The [published versus current comparison](baselines/2026-11-18-release-comparison/README.md)
adds the npm release and groups competitors by workflow.
The [November 21 performance stack comparison](baselines/2026-11-21-performance-stack/README.md)
reports the full Node and Ardia rerun on BetterSVG 0.5.2.
The [December 18 release 0.6.0 comparison](baselines/2026-12-18-release-0.6.0/README.md)
reports the Node and headless Chromium run for BetterSVG 0.6.0 against npm 0.5.1.

## Run it

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm --filter @mhaadi/svg build
pnpm --filter @better-svg/benchmarks bench:prepare
SVG_BENCH_REPETITIONS=5 pnpm --filter @better-svg/benchmarks bench:node
pnpm --filter @better-svg/benchmarks bench:serve
```

Open `http://127.0.0.1:4174/` in a visible desktop browser and click
"Run browser matrix". Keep the page visible until it reports that it saved
`.cache/browser.json`. Then, in another terminal:

```sh
pnpm --filter @better-svg/benchmarks bench:report
```

The collector runs the profiles sequentially in fresh 1200 by 720 same-origin
frames, one document per profile and scenario. It rotates profile order between
scenarios. Each scenario records one first-use sample, three warmups, and 15 warm
samples. First-use samples are single observations, not stable latency estimates.
Browser-process and operating-system caches are not reset between documents.
No other benchmark, build, or dev server should run during collection.
Frame callbacks that stall for a second mark the affected sample invalid, even
if the browser reports the document as visible. Host-window occlusion can pause
frames without updating that visibility value.

The server binds to loopback only. It accepts browser results at one fixed file,
with an origin check, a per-session token, and an 8 MiB request limit per batch. The collector uploads each document or capability result separately and writes the combined file after the final batch. It serves
uncompressed responses. Gzip and Brotli sizes are offline output measurements,
not the compression used by this HTTP server.

Generated apps, builds, and raw measurements stay in `packages/benchmarks/.cache`.
`report.md` and `summary.json` appear there after reporting. To include local
exports, run `bench:prepare -- --trusted-corpus /absolute/path/to/svg-files` instead of the
normal preparation command. Only use SVG files you trust to run in your browser.
The raw inline profile renders their active content in the collector's origin.
Only top-level `.svg` files are read. Preparation
replaces generated profile folders, so rerun both Node and browser measurements
after changing the corpus or scripts. Unique-icon rendering samples across the
whole input list, including repository assets and any extra exports.
Build the SVG package from the same commit before preparing. Preparation and
collection reject tracked changes to benchmark inputs or a different source commit.

## Comparison groups

- Static assets: Better SVG and the published Vite SVGR plugin with optimization
  off and on, plus unplugin-icons using the same local SVG files. The React inline
  markup control uses raw HTML.
- Named local icons: published Better SVG and the workspace with optimization off,
  plus the workspace's current and narrow configurations.
  Legacy precompiled and current tree-precompiled profiles use the same corpus.
  Named profiles disable pruning for the full-set comparison and use each
  package's default behavior for the page that references one icon.
- Runtime URLs: published and workspace Better SVG, `react-svg`, and
  `react-inlinesvg` load the same same-origin files. The profiles retain their
  normal library caches. Fresh URLs isolate the first sample
  from the browser's HTTP cache; later samples reuse the URL.
- Node SSR: count rendered SVGs before comparing timings. An empty or wrapper-only
  response is unsupported for static SSR, not a performance win.

Astro, automatic catalog discovery, React Native, real mobile hardware,
and browser engines other than the recorded engine require separate runs. Desktop
viewport emulation is not a mobile-device measurement.

## Corpus and correctness

Use identical input files for every adapter. Start with a deterministic sample of
100 Lucide catalog icons, the repository's logo and favicon, and hand-authored
capability fixtures. Record input hashes, dependency versions, and the source
commit. Allow additional local exports without modifying the originals. The small
repository sample does not establish representative Figma or Inkscape behavior.

Keep capability fixtures outside the timing corpus. Check IDs, references,
explicit paints, masks, accessible text, root attributes, sizing, external CSS,
and sanitizer behavior. Report unsupported capabilities instead of adding hidden
helpers to competitors. Raw and optimized outputs must not be treated as
equivalent merely because their file sizes differ.

## Measurements

- Independent production builds per adapter, including emitted JavaScript, CSS,
  and SVG assets. Record raw, gzip, and Brotli sizes. Shared React cost stays in
  every build; also report the inline control, not a selectively subtracted size.
  Fixture bundles include the benchmark controller and browser hydration probe;
  absolute sizes are not comparable across baseline changes in that probe code.
- Fresh-process Vite startup to entry-response readiness, production build time,
  and an SVG edit followed by transformed-module readiness. Do not label that
  last metric browser HMR or include an unrequested page reload in it.
- Browser first mount, subsequent remounts, and root-attribute updates. Separate
  one icon, many instances of one icon, and many unique icons. Wait for all SVGs,
  inspect final dimensions and computed paints, then record a paint-opportunity
  proxy using two animation frames. This is not a physical display timestamp.
- Runtime resource-load counts and transferred bytes, including duplicate loads.
  Resource Timing entries include cache hits and coalesced fetches, so they are
  not a wire-level request count. Encoded body sizes can repeat cached bodies.
  Count failures and timeouts rather than dropping slow or failed samples.
- Node SSR latency and compressed HTML only for adapters that render the expected
  number of SVGs. This is component serialization, not server TTFB.
- Raw samples plus median and p95. Record repetitions, viewport, browser version,
  Node version, operating system, CPU, and cache state. Module-import, HTTP,
  library-cache, and operating-system file-cache states are different and must be
  described separately.

Warm up before warm measurements, rotate adapter order, and keep workloads
sequential. Do not infer memory leaks from one heap reading. Browser memory and
long-task APIs are optional diagnostics, with availability recorded.

## Experimental optimizer

The candidate is an explicit list of document-cleanup plugins and a restricted
`convertPathData` configuration. It does not convert shapes, merge paths or
groups, inline CSS, remove IDs, or strip default attributes. It is a benchmark
candidate, not a released preset or a promise of lossless geometry. SVGR's normal
optimizer uses the version it declares; do not silently replace it with ours.

SVGR's optimizer package declares `deepmerge` but does not import it in its
published implementation. The scoped workspace override removes that unused
dependency, which has advisory GHSA-gcqx-w48m-w2h4 and no published fix. It does
not replace the optimizer or modify SVGR's implementation.

## Reporting policy

Commit the specification, scripts, and a bounded baseline report. Keep generated
apps and builds in `.cache/`. Do not run browser benchmarks as timing gates in
shared CI. Correctness failures disqualify only the affected comparison, not all
other workflows. No overall winner, mobile extrapolation, or claims about untested
exports should be drawn from a desktop pilot.

## Repeated cold documents

The collector also records 15 fresh-document first-use runs per profile and scenario
in `coldRuns`, separately from the warm distributions in `runs`. Configure this with
`svgCollection.run({ coldRepetitions: 15, repetitions: 15, warmups: 3 })`. Each cold
run reloads the module graph and React root; HTTP, browser-process and OS caches
remain warm. These are document-cold measurements, not network-cold measurements.
Raw samples retain document time origins so isolation can be checked. The report
summarizes `coldRuns` separately from warm distributions, and the raw samples
remain available for inspection. Do not attribute differences between profiles
to individual pipeline stages.

## Isolated Node stages

Run `NODE_ENV=production node stages.mjs` from this directory. Set
`SVG_STAGE_OUTPUT=/absolute/output.json` to retain raw samples (default:
`/tmp/svg-stages.json`). The deterministic gradient/mask workload scales invariant
paths through 1, 24, 100 and 1,000. Each stage has 30 warmups and 100 samples.
Stages cover XML parsing plus sanitisation, warm ID scoping, scoping plus
serialization, and a static-component SSR render with an accessible title.
They are separate operations, not timings subtracted from unrelated profiles.
These Vite-loaded source measurements include development transforms and are not
production bundle or browser measurements, even with NODE_ENV=production.

The browser matrix records hydration commits and recoverable errors separately.
It generates the initial HTML with browser-side `renderToString`, so this probes
React hydration mechanics with available browser modules, not actual Node SSR
eligibility. Use the Node SSR results to determine whether a profile can provide
that HTML from a server. Server rendering and assigning initial HTML are outside
the hydration timer. Paint remains a separate opportunity measurement. The
report includes hydration columns for warm and document-cold runs.

`rotate-stages.mjs` runs four fresh-process pairs, alternating original/candidate
order. It temporarily creates an original ID module from a4c3fb4 next to the
source, compares scoped nodes and markup on every fixture, and removes the module
on completion. Do not run other workloads while collecting performance results.
Only the isolated ID stages use the selected module; SSR always uses the current
runtime and must not be interpreted as an original/candidate SSR comparison.
`bundle-stages.mjs` measures the isolated ID entry as a minified ES module, including
its dependencies; run while the original module exists. This is not a consumer
application bundle measurement.

To run a focused workflow matrix, set `SVG_BENCH_PROFILES` to a comma-separated
list of profile IDs for both preparation and measurement, for example:

```sh
SVG_BENCH_PROFILES=better-static,better-static-content,svgr-raw pnpm --filter @better-svg/benchmarks bench:prepare
SVG_BENCH_PROFILES=better-static,better-static-content,svgr-raw SVG_BENCH_REPETITIONS=3 pnpm --filter @better-svg/benchmarks bench:node
```

The opt-in `better-static-content` profile retains fallback data and pre-renders
ID-free children. Generated timing fixtures now include zero-ID paths, shared
gradient/mask references and dense IDs at 24 and 1,000 paths/groups. The browser
collector adds 24-instance complex scenarios, while the one-icon sparse build
continues to reference only the first Lucide icon.

The [December performance experiments](baselines/2026-12-18-reference-plan/README.md)
include raw stages, repeated production-browser commits, build/delivery comparisons
and limitations. No symbol renderer or alternate browser parser is enabled in the
published package as a result of those exploratory probes.
