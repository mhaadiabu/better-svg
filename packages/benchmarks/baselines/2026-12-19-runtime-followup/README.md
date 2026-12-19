# Stable-source cache and paired follow-up

The temporary-node cache is gone. Sparse scoping now caches only stable source nodes and child arrays, and the density decision sits outside the child loop. The ordinary and scoped renderers share serialization rules. Title-free presentation also avoids allocating a cache it will never use.

The earlier unique-precompiled loss against unmodified 0.6.0 did not persist across three fresh browser processes: the pooled median paired delta is −2.1 ms across 36 blocks, with 26 faster pairs. Dense scope-plus-serialization no longer shows the earlier consistent 4–13% stage penalty. Browser dense timing remains unresolved because of large variance. Repeated precompiled is still slightly slower in the pooled comparison with the previous PR head; that result is retained below.

## Revisions and release correction

- `original`: unmodified `05aa4d3`; identical package source at benchmark PR #93 head `3ce299c`.
- `previous`: original PR #94 head `5a945cf`.
- `candidate`: package source at `2ced9e6`, including the stable-source cache and lazy presentation allocation. Later commits add only measurement scripts and documentation.
- `eager`: diagnostic build of the candidate that restores the three old eager-presentation expressions. The build plugin changes generated JavaScript only, validates every replacement and adds no switch to the shipped package.

The first follow-up commit, `98eabca`, restores exactly `## 0.6.0` and removes the blank line between Changed bullets. The release workflow matches that heading literally. Its exact embedded Node extractor was run with `GITHUB_REF_NAME=@mhaadi/svg@0.6.0`, `GITHUB_REPOSITORY=mhaadiabu/better-svg` and a temporary output directory. [release-notes.md](release-notes.md) is the resulting file. Version 0.6.0 remains pending; no merge, tag, npm publication or GitHub Release was created.

## Browser evidence

Three separate headless Chromium processes measured unique-100 and repeated-1000. Each cell has 12 matched blocks per process, giving 36 matched candidate/reference documents for those workloads. Sparse workloads have 12 matched blocks. Dense legacy precompiled has a separate 12-block run. Every document contains first use, one warmup and one retained warm measurement. The tables use retained warm ready time.

Negative deltas mean the candidate was faster. These are medians of within-block differences, which need not equal the difference between the two marginal medians. IQR uses linearly interpolated quartiles; SD is the sample standard deviation of the paired differences. Counts and complete order-stratified results are in [summary.json](summary.json). The data are not a CI gate or a significance test.

### Against unmodified 0.6.0

| Profile | Workload | Pairs | Paired median Δ ms | IQR ms | SD ms | Faster pairs |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| better-precompiled | unique-100 | 36 | -2.1 | -8.0 to +2.0 | 16.0 | 26/36 |
| better-precompiled | repeated-1000 | 36 | -1.0 | -4.6 to +2.7 | 12.3 | 20/36 |
| better-precompiled | sparse-complex-24 | 12 | -7.8 | -14.7 to -4.5 | 18.2 | 10/12 |
| better-precompiled | dense-complex-24 | 12 | +8.0 | -11.4 to +265.5 | 625.2 | 6/12 |
| better-raw | unique-100 | 36 | -1.3 | -5.9 to +0.8 | 10.0 | 25/36 |
| better-raw | repeated-1000 | 36 | -1.7 | -7.7 to +4.8 | 19.5 | 19/36 |
| better-raw | sparse-complex-24 | 12 | -5.9 | -6.3 to -5.2 | 7.5 | 11/12 |

### Against the previous PR head

| Profile | Workload | Pairs | Paired median Δ ms | IQR ms | SD ms | Faster pairs |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| better-precompiled | unique-100 | 36 | +0.1 | -3.7 to +3.5 | 10.9 | 18/36 |
| better-precompiled | repeated-1000 | 36 | +1.5 | -2.2 to +4.3 | 10.5 | 13/36 |
| better-precompiled | sparse-complex-24 | 12 | +1.1 | -1.6 to +2.8 | 6.1 | 5/12 |
| better-precompiled | dense-complex-24 | 12 | +2.5 | -23.1 to +19.7 | 695.7 | 5/12 |
| better-raw | unique-100 | 36 | -3.1 | -7.0 to -0.8 | 10.2 | 30/36 |
| better-raw | repeated-1000 | 36 | -1.9 | -5.2 to +3.7 | 20.9 | 19/36 |
| better-raw | sparse-complex-24 | 12 | -1.6 | -5.0 to -0.3 | 11.6 | 9/12 |

The pooled previous-head unique-precompiled result is effectively unchanged: 29.9 versus 30.0 ms, with a +0.1 ms median paired delta and 18/36 faster pairs. Raw unique improved against that head in 30/36 pairs, with a −3.1 ms median paired delta. Sparse raw retained its improvement against the previous head in 9/12 pairs; its paired IQR is entirely below zero. Sparse precompiled retains its improvement against unmodified 0.6.0, but this follow-up does not establish a further browser gain against the previous head.

Repeated precompiled retains a +1.5 ms pooled paired delta against the previous head. The cohort medians were +1.8, +2.7 and −1.0 ms. Its pooled IQR crosses zero, and the latest fresh-process cohort reversed the direction. This remains an unresolved small timing difference, not a claimed win or proof of zero regression.

Dense has marginal medians of 534.9 versus 538.7 ms against unmodified 0.6.0. Its paired median is +8.0 ms, IQR −11.4 to +265.5 ms and SD 625.2 ms. All outliers remain, including paired differences above 1.6 seconds. Twelve blocks do not make this workload precise enough to resolve a small package-only effect.

There are 540 distinct package-comparison document origins and 1,080 retained first-use/warm samples in the derived merge. Expected SVG counts, dimensions, updates and hydration checks passed for every sample. The 48 eager-counterfactual documents remain in their raw archive and are analysed separately. No slow or failed sample from a completed collection was screened out.

## Controlled allocation ablation

The title-free presentation probe counted 1,000 WeakMap constructions in the previous implementation and zero in the candidate. That establishes removed allocations; it does not establish the timing cause of the repeated-precompiled difference.

A fresh Chromium process ran 12 four-version blocks per workload with a balanced Williams order. Besides warm ready time, the outer harness measured complete suite elapsed time, including first use, warmup, retained samples, SSR setup, hydration/update work, frame waits and unmount. The suite timer does not alter the internal ready timer.

| Eager minus lazy candidate | Ready paired median ms | Ready IQR ms | Suite paired median ms | Suite IQR ms | Eager faster ready pairs |
| --- | ---: | --- | ---: | --- | ---: |
| better-precompiled / unique-100 | -2.4 | -6.0 to +2.4 | -9.3 | -16.8 to +5.1 | 8/12 |
| better-precompiled / repeated-1000 | +4.1 | -2.4 to +7.4 | +17.9 | -7.6 to +49.7 | 4/12 |
| better-raw / unique-100 | +2.1 | -0.9 to +3.5 | +0.9 | -58.1 to +19.7 | 4/12 |
| better-raw / repeated-1000 | +0.3 | -4.7 to +3.1 | +28.9 | -37.2 to +48.9 | 5/12 |

Eager allocation did not recover repeated-precompiled performance: it was slower in 8/12 pairs. The candidate keeps lazy allocation for its measured allocation reduction. These mixed timing results do not prove a GC-phase mechanism. An initial 58-document ablation pilot was stopped to add the suite timer; its partial raw results are also retained and excluded from the tables.

## Isolated stages and actual work

The experiments ran sequentially, with no browser timing collection overlapping builds, tests or Node stages. Each stage has 30 warmups and 100 samples per fresh process. Four alternating process pairs were collected for each of three experiments. `branch-stages.json.gz` isolates the branch/closure move. `stable-stages.json.gz` tests the stable-source design. `uncached-stages.json.gz` also measures ordinary serialization directly; a cached zero-ID scope measurement cannot serve as that guard.

The original AST is copied alongside the original ID module for the latter two experiments, so the original serializer is measured independently of candidate changes. Scoped tree and markup equality are asserted. These are Vite-loaded source stages, not production bundle or browser timings. SSR and parsing rows always use the current supporting runtime and are excluded from version attribution.

At 1,000 paths in the stable-source experiment:

| Pair | Sparse original → candidate ms | Dense original → candidate ms |
| --- | --- | --- |
| 0 | 0.239 → 0.059 | 5.134 → 5.171 |
| 1 | 0.286 → 0.073 | 5.063 → 5.103 |
| 2 | 0.352 → 0.052 | 5.566 → 5.077 |
| 3 | 0.334 → 0.052 | 5.172 → 5.103 |

Sparse improved 74–85% in every pair. Dense deltas were +0.7%, +0.8%, −8.8% and −1.3%. In the additional uncached guard, dense scope-plus-serialization deltas were −20.0%, −16.9%, +2.5% and −2.6%; ordinary dense serialization was faster in three pairs and slower in one. These data do not reproduce the earlier consistent dense stage penalty. They also do not prove that every small serialization difference is eliminated.

[work-counts.json](work-counts.json) records a separate counter probe of 24 sparse instances with 1,000 paths. Serialization cache writes fell from 1,073 to 2. Transient rewritten-node keys fell from 72 to zero. Cumulative UTF-8 string payload passed to WeakMap.set fell from 626,804 to 24,914 bytes. Those byte counts are not retained JavaScript heap measurements. The probe also compared scoped output on all 116 timing/contract SVGs twice, plus a shared child-array check across SVG and HTML contexts. Output matched.

## Profiles, callbacks and memory

The 12 CPU profiles cover both unique-100 and repeated-1000 for raw and legacy precompiled across all three package revisions. They include nine retained samples plus warmups and the entire suite. [cpu-summary.json](cpu-summary.json) retains sample weights, source locations and nearby bundle text. React DOM property handling and node removal are the largest named costs; unattributed program time and GC are substantial. The profiles do not identify a new dominant candidate serializer frame or isolate a mount-only CPU cost.

The warm ID-free path returns the shared parsed content before constructing a scoped serialization callback. Its inner markup has already been cached. A remaining repeated-icon difference cannot simply be assigned to recursive subtree serialization. The allocation ablation did not establish a replacement cause. Further small browser timing claims would need more precise native/renderer investigation; changing output, skipping callbacks/SSR or hiding losses is not an acceptable optimisation.

`contracts.json.gz` contains 120 fixture-case records across five profiles and three revisions. All 80 candidate/reference case comparisons have equal observations after normalising per-SVG IDs, with no duplicate IDs or load errors. The existing callback guards passed: notification identity changes, Strict Mode once-only callbacks, replaced immediate sources, obsolete URL responses, error fallback, SSR placeholders and hydration. No unit tests were added.

`memory.json.gz` is separate from timing collection. It forces GC before the first suite and after each of six suites per document, then records Runtime heap usage, DOM counters and remaining SVG count. All 18 documents had zero retained SVGs after every suite and unchanged DOM/listener counts within each document. Post-GC JS heap still grew about 128–196 KiB from the first to sixth sample across all three revisions. The numbers include the renderer isolate, JIT/inspector state and other retained document contexts. They are not per-component heap sizes, a zero-growth claim or a long-term leak study. No candidate-specific DOM retention was observed; startup heap growth remains a limitation of this short probe.

## Reproduction and verification

After collection, review identified that the old controller wait did not explicitly reject an unchanged time origin on same-URL reloads. The revised harness requires the exact requested URL, a different time origin and the expected controller profile, and retries transient execution-context destruction during navigation. A same-URL reload probe recorded four distinct documents and zero accepted old origins. [navigation-audit.json](navigation-audit.json) also verifies 540 distinct archived origins and zero profile or entry-bundle mismatches. The archived timing data were collected before this stronger prospective guard; the audit found no observed stale-page reuse or wrong build, but does not retroactively change that collection method. Raw timing data are unchanged.

```sh
ROUNDS=2 VARIANTS=candidate PROFILES=better-raw SCENARIOS=one,one OUTPUT=/tmp/svg-follow-navigation.json node packages/benchmarks/paired-browser.mjs
```

[builds.json](builds.json) records runtime sources, harness revision and the actual entry-file hashes. Prepare the same 108 timing inputs and eight contracts as the previous report. Keep the original snapshot under `.cache/original`, the `5a945cf` snapshot under `.cache/previous`, and the candidate under `.cache/candidate`. Snapshot only generated output; the builder clears old assets. Merge both timing and contract icon folders into `.cache/icons`. The library source and fixture corpus are unchanged by the eager experiment.

Build the candidate, then the diagnostic counterfactual:

```sh
pnpm --filter @mhaadi/svg build
SVG_BENCH_PROFILES=better-precompiled,better-raw,better-static,better-static-content,better-url VARIANT=candidate node packages/benchmarks/paired-build.mjs
SVG_BENCH_PROFILES=better-precompiled,better-raw VARIANT=eager node packages/benchmarks/paired-build.mjs
```

Start dedicated headless Chromium with port 9235 and a fresh user-data directory per process:

```sh
chromium --headless=new --no-sandbox --disable-gpu --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --enable-precise-memory-info --remote-debugging-port=9235 --user-data-dir=/tmp/svg-opt-followup-chromium about:blank
```

The viewport is 1200 × 720 at DPR 1 on the same four-logical-CPU Intel i7-4600U Linux host, Chromium 159.0.8154.58 and Node 26.15.1. Profiles use seeded Fisher–Yates shuffling. Three-version blocks cycle all six orders; four-version blocks use a balanced Williams order. Documents are fresh; process, HTTP and OS caches stay warm. Normal timing runs never force GC. CPU frequency, native SVG/DOM work, JIT, GC and shared-host scheduling still limit precision.

```sh
ROUNDS=12 VARIANTS=original,previous,candidate PROFILES=better-precompiled,better-raw SCENARIOS=unique-100,repeated-1000,sparse-complex-24 OUTPUT=/tmp/svg-follow-browser.json node packages/benchmarks/paired-browser.mjs
ROUNDS=12 VARIANTS=original,previous,candidate PROFILES=better-precompiled,better-raw SCENARIOS=unique-100,repeated-1000 OUTPUT=/tmp/svg-follow-browser-repeat.json node packages/benchmarks/paired-browser.mjs
ROUNDS=12 VARIANTS=original,previous,candidate PROFILES=better-precompiled SCENARIOS=dense-complex-24 OUTPUT=/tmp/svg-follow-dense-browser.json node packages/benchmarks/paired-browser.mjs
ROUNDS=12 SUITE_TIMING=1 VARIANTS=original,previous,candidate,eager PROFILES=better-precompiled,better-raw SCENARIOS=unique-100,repeated-1000 OUTPUT=/tmp/svg-follow-eager-ablation.json node packages/benchmarks/paired-browser.mjs
ROUNDS=1 TRACE=1 REPETITIONS=8 WARMUPS=2 VARIANTS=original,previous,candidate PROFILES=better-precompiled,better-raw SCENARIOS=unique-100,repeated-1000 OUTPUT=/tmp/svg-follow-profiles.json node packages/benchmarks/paired-browser.mjs
ROUNDS=1 MEMORY=1 VARIANTS=original,previous,candidate PROFILES=better-precompiled,better-raw SCENARIOS=unique-100,repeated-1000,sparse-complex-24 OUTPUT=/tmp/svg-follow-memory.json node packages/benchmarks/paired-browser.mjs
ROUNDS=1 CONTRACTS=1 VARIANTS=original,previous,candidate PROFILES=better-raw,better-precompiled,better-static,better-static-content,better-url SCENARIOS=contracts OUTPUT=/tmp/svg-follow-contracts.json node packages/benchmarks/paired-browser.mjs
SVG_CACHE_WORK_OUTPUT=/tmp/svg-follow-cache-work.json node packages/benchmarks/cache-work.mjs
SVG_STAGE_REFERENCE=05aa4d3 SVG_STAGE_RUNS=4 SVG_STAGE_DIRECTORY=.cache/followup-uncached-stages node packages/benchmarks/rotate-stages.mjs
```

Run timing collection separately from profiles, memory probes, builds, tests and stages. The first and repeat timing commands used different Chromium processes; the allocation ablation used a third. Raw gzip archives retain the original round numbers. `paired-merged.json.gz` derives distinct round ranges per cohort and excludes only the separately analysed eager diagnostic. `cohort` and `cohortRound` retain the provenance. Generate summaries with:

```sh
node packages/benchmarks/paired-summary.mjs packages/benchmarks/baselines/2026-12-19-runtime-followup/paired-merged.json.gz /tmp/summary.json
CANDIDATE_VARIANT=eager REFERENCE_VARIANTS=candidate node packages/benchmarks/paired-summary.mjs packages/benchmarks/baselines/2026-12-19-runtime-followup/allocation-ablation.json.gz /tmp/allocation-ready.json
METRIC=totalSuiteMs CANDIDATE_VARIANT=eager REFERENCE_VARIANTS=candidate node packages/benchmarks/paired-summary.mjs packages/benchmarks/baselines/2026-12-19-runtime-followup/allocation-ablation.json.gz /tmp/allocation-suite.json
```

Final checks passed: `pnpm run lint`, `pnpm run check-types`, `pnpm run test` (330 passed, one skipped, 17 files), `pnpm run build`, `pnpm --filter @mhaadi/svg check:package` (94 sourcemaps, packed Node entries, eight adapters' name types), and exact release-note extraction. `@mhaadi/svg` stays 0.6.0 with the exact changelog heading and updated consumer notes. The release tag and GitHub Release remain planned for the authorised release after merge. This PR does not create either.
