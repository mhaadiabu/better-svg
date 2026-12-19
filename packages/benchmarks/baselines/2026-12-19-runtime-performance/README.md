# Runtime optimisation follow-up

These measurements describe PR #94 at `5a945cf`. The [later paired follow-up](../2026-12-19-runtime-followup/README.md) updates the implementation, restores the exact release heading and adds stronger variance, allocation and memory evidence. Raw measurements below are unchanged.

The strongest result is sparse-ID serialization. The first recursive cache also made dense serialization slower. The final implementation keeps the existing 16-ID sparse-reference threshold and bypasses cache dispatch for uncached rendering.

This branch starts at `3ce299c`, the benchmark PR #93 head. `packages/svg` has no source differences between that commit and `05aa4d3`. The original browser builds therefore measure unmodified `05aa4d3`. npm controls use 0.5.1. The PR targets `release/svg-0.6.0` directly. Its delta beyond #93 is the runtime changes, comparison scripts, this archive, the unreleased changelog entry and a note explaining the website's historical snapshot. Nothing was merged, tagged or published.

## What changed

- Sparse reference rewrites reuse serialized descendants even when their parent needs new IDs. The previous cache reused only whole unchanged root children. A rewritten group containing 1,000 unchanged paths still serialized those paths on every instance.
- Dense rewrites retain the original serialization path. Caching every newly rewritten node added bookkeeping without reuse. The existing 16-ID threshold already separates sparse reference planning from dense traversal; serialization now follows that boundary too.
- React skips asynchronous success notifications for immediately available artwork when there is no load callback. Error callbacks still receive errors. Consumers with load callbacks keep the original notification and thrown-callback handling.
- The public serializer remains uncached. Cached SVG and HTML contexts are separate, including foreign content. ID collection, sanitisation, cache keys and fetch policy are unchanged.

## Paired browser measurements

Five fresh documents per version, profile and scenario. Each document has first use, one warmup and one retained warm sample. Rows below report warm ready medians in milliseconds. See `paired.json` for every sample, first-use timing, hydration, update, Resource Timing entry, document origin and output count. Timings from the earlier clustered baseline are not paired with these measurements.

| Profile | Workload | Original 0.6.0 | Candidate | Change |
| --- | --- | ---: | ---: | ---: |
| better-url | repeated-1000 | 60.5 | 60.8 | +0.5% |
| better-url | unique-100 | 30.9 | 31.6 | +2.3% |
| better-url | sparse-complex-24 | 59.0 | 49.6 | -15.9% |
| better-raw | repeated-1000 | 51.2 | 53.2 | +3.9% |
| better-raw | unique-100 | 34.1 | 35.0 | +2.6% |
| better-raw | sparse-complex-24 | 63.3 | 46.6 | -26.4% |
| better-precompiled | repeated-1000 | 57.1 | 52.0 | -8.9% |
| better-precompiled | unique-100 | 31.0 | 34.4 | +11.0% |
| better-precompiled | sparse-complex-24 | 52.9 | 45.6 | -13.8% |
| better-static | repeated-1000 | 53.0 | 50.8 | -4.2% |
| better-static | unique-100 | 29.7 | 30.5 | +2.7% |
| better-static | sparse-complex-24 | 53.0 | 51.3 | -3.2% |
| better-static-content | repeated-1000 | 49.5 | 51.1 | +3.2% |
| better-static-content | unique-100 | 30.0 | 29.7 | -1.0% |
| better-static-content | sparse-complex-24 | 63.3 | 48.5 | -23.4% |

The npm 0.5.1 controls are in the same raw file. Repeated URL was 66.5 ms, repeated raw was 59.8 ms and unique raw was 39.0 ms. Sparse legacy precompiled was 97.5 ms. These differ substantially from the archived clustered run, even before changing the runtime. The old URL 115.8 versus 70.8 ms and sparse precompiled 140.2 versus 76.2 ms comparisons cannot be treated as fixed costs of the two versions.

The final candidate has a remaining loss on unique legacy precompiled icons: 31.0 to 34.4 ms. Repeated raw icons rose from 51.2 to 53.2 ms. These are not hidden or claimed as wins. Repeated URL is effectively unchanged. The older URL regression does not reproduce under this protocol, and the raw unique result is 34.1 versus 35.0 ms. Those reported regressions are not all solved by the patch.

The intermediate candidate's static-content repeated loss (47.8 to 60.7 ms) reversed in an eight-round confirmation (55.7 to 52.1 ms). Its URL unique loss persisted in that confirmation (29.7 to 33.7 ms). The ordinary serializer was then restored exactly to the original implementation, with recursive caching kept separate. The final candidate is in `paired.json`; intermediate builds and measurements remain in `intermediate-*.json`. Final URL unique is 30.9 versus 31.6 ms. Static-content repeated is 49.5 versus 51.1 ms. Static-content versus regular static imports changed order between passes, so no consistent static-content win is established.

## Rejected approach

`rejected-recursive-0-{original,candidate}.json` retain the isolated fresh-process ablation of recursively caching all serialized nodes. Sparse scope plus serialization fell from 0.257 to 0.119 ms at 1,000 paths. Dense rose from 6.548 to 9.618 ms. That approach was narrowed before the final browser pass. These are Vite-loaded Node stage measurements, not browser timings. SSR rows in these files always use the current runtime and are not original/candidate SSR comparisons.

## Final guardrails and attribution

`guardrails.json` has one final fresh-document pair per profile on dense IDs, zero IDs, a 24-icon grid and one icon: 40 documents and 80 retained samples. All have matching expected SVG counts, dimensions and updates, no reported load errors and no recoverable hydration errors. Dense raw warm ready was 584 versus 617 ms; dense URL was 608 versus 566 ms. One pair per cell does not establish a dense performance improvement. The earlier two-round guardrail pass is retained separately.

`contracts.json` records both versions on all eight contract fixtures across five profiles. All 40 paired cases have equal observations after normalising per-SVG IDs. There are no duplicate IDs or reported load errors. `contract-equivalence.json` records the comparison. `equivalence.json` records a separate inline Node check: cached and ordinary serialization matched on all 116 available timing/contract SVGs twice, plus a shared-node SVG/HTML context check.

`promise-counts.json` is an instrumented probe, with zero warmups and first-use plus one warm sample for 1,000 raw named icons. It counted 8,000 `Promise.then` registrations in the original and zero in the candidate. These timing samples are excluded from the main result. This proves removed notification work, not an 8,000-operation estimate derived from elapsed time.

`profiled-browser.json` and the compressed `.cpuprofile` files are separate uninstrumented CPU captures of sparse legacy precompiled rendering. The profiles cover the complete suite, including SSR setup, hydration, update and unmount. Browser/native work, React property writes (including innerHTML) and DOM removal dominate; GC also appears. They do not isolate mount serialization or explain the complete ready-time difference.

The final isolated stage files use two fresh-process pairs in opposite orders. At 1,000 sparse paths, scope plus serialization changed from 0.249 to 0.140 ms and from 0.312 to 0.123 ms. Dense changed from 5.699 to 6.444 ms and from 6.109 to 6.337 ms. That remaining 4–13% dense stage loss is retained. Zero-ID scope/serialization remained below 0.001 ms. No claim is made that every regression is resolved. The cache also retains descendant strings while their parsed trees remain alive; this is not a long-term memory or leak study.

## Conditions and reproduction

Run from the repository root. Build the package and prepare the selected benchmark profiles at each source revision in separate ordinary checkouts. Run `paired-build.mjs` with `VARIANT=original` or `VARIANT=candidate`; it builds timing and contract fixtures and snapshots their `dist` directories under `.cache/<variant>/<profile>/dist`. Copy the original snapshot into the candidate checkout's cache. Copy `.cache/better-raw/icons` and `.cache/contracts-better-raw/icons` to `.cache/icons` for the shared URL endpoint. The builds use relative asset URLs so both snapshots can be served together. `builds.json` records source revisions, the scripts referenced by each index and emitted JavaScript SHA-256 hashes. Earlier repeated snapshot copies left unused old assets on disk. The measured index always referenced its current bundle; delivery figures exclude those unused files. The snapshot builder now clears the destination before copying.

Use this profile list for preparation and snapshots:

```sh
SVG_BENCH_PROFILES=released-raw,released-precompiled,released-url,better-raw,better-precompiled,better-static,better-static-content,better-url pnpm --filter @better-svg/benchmarks bench:prepare
SVG_BENCH_PROFILES=released-raw,released-precompiled,released-url,better-raw,better-precompiled,better-static,better-static-content,better-url VARIANT=candidate node packages/benchmarks/paired-build.mjs
```

Start a dedicated Chromium process:

```sh
chromium --headless=new --no-sandbox --disable-gpu --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --remote-debugging-port=9235 --user-data-dir=/tmp/svg-opt-chromium about:blank
```

Then run:

```sh
ROUNDS=5 PROFILES=released-raw,released-precompiled,released-url,better-raw,better-precompiled,better-static,better-static-content,better-url SCENARIOS=repeated-1000,unique-100,sparse-complex-24 OUTPUT=/tmp/svg-final-paired.json node packages/benchmarks/paired-browser.mjs
```

The script serves loopback on port 4190 and drives Chromium over CDP. Viewport is 1200 × 720 at DPR 1. It uses seeded profile shuffling and reverses candidate/original order on alternate rounds. Release controls run once per round. Documents are fresh; browser, HTTP and OS caches stay warm. SVG responses use the baseline's `public, max-age=3600` policy. No forced GC or CPU throttling is applied. The comparison uses headless Chromium 159.0.8154.58 on the same four-logical-CPU Intel i7-4600U Linux machine as the archived baseline. The machine is shared and CPU frequency, thermal behaviour, GC, DOM allocation and hydration work can affect later samples. There are only five independent warm samples per cell, so this is not a significance test or a timing gate.

An initial harness attempt omitted public SVG cache headers and triggered repeated fetches. Those timings were discarded. A broader pilot exposed the dense cache regression; it was stopped to revise the implementation. The final main pass has 195 distinct document origins and 390 retained mount/update samples, with expected SVG counts, dimensions and updates and no reported errors. The sparse fixture renders 24,192 elements for 24 SVG instances. The browser hydration probe uses browser `renderToString`; it is not evidence of Node SSR eligibility.

## Verification and release

`pnpm run lint`, `pnpm run check-types`, `pnpm run test`, `pnpm run build` and `pnpm --filter @mhaadi/svg check:package` passed. Existing tests: 330 passed, one skipped, 17 files. No unit tests were added. Package checks verified 94 sourcemaps, packed Node entries and name types for eight adapters.

`@mhaadi/svg` remains 0.6.0, explicitly unreleased. Its changelog includes the runtime changes. The normal `@mhaadi/svg@0.6.0` tag and GitHub Release remain planned for the authorised release after merge; this PR does not create either. Internal package versions are unchanged.

Run the additional probes separately from timing collection:

```sh
ROUNDS=1 PROFILES=better-raw,better-precompiled,better-static,better-static-content,better-url SCENARIOS=dense-complex-24,zero-complex-24,grid-24,one OUTPUT=/tmp/svg-final-guardrails.json node packages/benchmarks/paired-browser.mjs
ROUNDS=1 CONTRACTS=1 PROFILES=better-raw,better-precompiled,better-static,better-static-content,better-url SCENARIOS=contracts OUTPUT=/tmp/svg-contracts.json node packages/benchmarks/paired-browser.mjs
ROUNDS=1 TRACE=1 PROFILES=better-precompiled SCENARIOS=sparse-complex-24 OUTPUT=/tmp/svg-trace.json node packages/benchmarks/paired-browser.mjs
ROUNDS=1 COUNT_PROMISES=1 WARMUPS=0 PROFILES=better-raw SCENARIOS=repeated-1000 OUTPUT=/tmp/svg-promises.json node packages/benchmarks/paired-browser.mjs
SVG_STAGE_REFERENCE=05aa4d3 SVG_STAGE_RUNS=2 node packages/benchmarks/rotate-stages.mjs
```

CPU profiles are written to `/tmp/svg-<variant>-<profile>-<scenario>.cpuprofile`. Stage samples are written under `.cache/rotated-stages`. Stage comparisons assert equal scoped trees and markup. As before, their SSR rows always use the current runtime and are excluded from the original/candidate attribution.

`delivery.json` compares the actual entry scripts referenced by each snapshot, using gzip defaults and Brotli quality 6. The candidate adds 574–660 raw bytes and 63–182 gzip bytes across these five profiles. It is a small delivery cost, not a bundle-size improvement. The benchmark entry includes browser SSR machinery; these are not minimal consumer application sizes.
