# React SVG release 0.6.0 benchmark

This run compares workspace BetterSVG 0.6.0 and npm BetterSVG 0.5.1 with
vite-plugin-svgr 5.2.0, unplugin-icons 24.0.0, react-svg 19.2.8,
react-inlinesvg 4.6.0, and an inline React control. Source commit
`05aa4d39f943c3d51d5a32136fa1ee25a677ad2e` adds the prepared complex
workloads and hydration probe. The run prepared all 19 profiles with 108
timing inputs and 8 separate capability fixtures.

[Full report](report.md) · [Raw Node results](node.json) · [Raw browser results](browser.json)

## Results

- **Named raw.** The 1,000-copy warm remount median was 118.5 ms for 0.6.0
  and 104.2 ms for 0.5.1, while the update median was 25.3 ms and 28.0 ms. The
  24-icon grid was 5.2 ms and 5.1 ms. The 100-unique-icon workload was 75.8 ms
  and 42.8 ms, but that workload now samples generated complex fixtures too,
  so its absolute values are not comparable to earlier 102-input runs. Full
  initial JavaScript was 170.6 kB and 169.9 kB gzip. Both profiles passed 5/5
  development transform probes, and the production build median was 199 ms for
  0.6.0 and 321 ms for 0.5.1.
- **Legacy precompiled and compact trees.** Compact tree took 34.1 ms on 100
  unique icons, compared with 32.4 ms for 0.6.0 legacy precompiled and 42.6 ms
  for 0.5.1 legacy precompiled. For 1,000 copies, compact tree took 91.1 ms,
  legacy precompiled took 93.8 ms, and released legacy precompiled took
  103.1 ms. Full emitted JavaScript was 170.7 kB for compact tree and 198.7 kB
  for 0.6.0 legacy precompiled. On sparse complex icons, compact tree took
  118.8 ms (14/15 valid) while 0.6.0 legacy precompiled took 140.2 ms (14/15
  valid) and 0.5.1 legacy precompiled took 76.2 ms (15/15 valid).
- **Static imports.** BetterSVG built the full fixture in 366 ms, compared with
  940 ms for raw SVGR, 1,355 ms for optimized SVGR, and 1,166 ms for
  unplugin-icons. All four rendered 100 SVGs in the Node SSR probe. On the
  24-icon grid, BetterSVG's 4.3 ms median was slower than raw SVGR at 2.0 ms,
  optimized SVGR at 0.9 ms, and unplugin-icons at 1.0 ms. Full initial
  JavaScript was 166.9 kB for BetterSVG, compared with 163.1, 156.1, and
  163.5 kB. The opt-in pre-rendered static profile took 100.4 ms on 1,000 copies
  versus 82.5 ms for regular static import, and emitted 170.7 kB versus
  166.9 kB of JavaScript.
- **Runtime URLs.** The 1,000-copy warm median was 115.8 ms for 0.6.0 and
  70.8 ms for 0.5.1; the 100-icon grid was 2.8 ms and 5.6 ms. The first-use
  1,000-copy sample was 306.6 ms for 0.6.0 and 123.3 ms for 0.5.1. Both
  produced one Resource Timing entry and one transferred response for that
  scenario.
- **Complex workloads.** For 24 copies of a 1,000-path sparse icon, raw named
  BetterSVG took 47.7 ms against 80.4 ms for 0.5.1, while 0.6.0 legacy
  precompiled took 140.2 ms against 76.2 ms. For dense IDs, raw named 0.6.0
  took 499.9 ms against 634.2 ms for 0.5.1, and optimized SVGR took 265.0 ms.
  These new scenarios have wide spreads, and four current named profiles plus
  one SVGR cold run produced frame-stalled samples at sparse IDs.
- **Hydration and repeated cold documents.** All 735 warm and 735 cold
  hydration probes completed with zero recoverable hydration errors. Of 1,995
  warm samples, 1,989 were valid; of 1,995 document-cold samples, 1,993 were
  valid. The two invalid cold samples were frame stalls in raw SVGR's sparse
  complex run. Document-cold hydration medians were often slower than warm
  hydration, for example 86.5 ms versus 54.5 ms for optimized SVGR on sparse
  complex icons.

## Conditions and limits

The 133 warm documents and 1,995 document-cold documents ran in headless
Chromium 159.0.8154.58 (`HeadlessChrome/159.0.0.0`) with a 1200 by 720 iframe
viewport, device pixel ratio 1, and 4 logical CPUs on one Intel i7-4600U Linux
machine. Chromium ran with `--headless=new`, background throttling disabled,
and software rendering; the run was driven over CDP through the same collector
iframe semantics and profile rotation as `collect.mjs`. The previous November
baseline used a visible Ardia Chromium 158 window, so cross-run browser and
environment comparisons are not controlled. HTTP ran uncompressed over
loopback; HTTP, browser-process, and OS caches remained warm across fresh
documents.

The fixture set grew from 102 to 108 timing inputs: the Lucide catalog updated
from 1.2.154 to 1.2.158 and six generated complex workloads were appended.
The unique-100 workload samples evenly across all timing inputs and therefore
includes five generated complex fixtures, which explains much of its increase
for every library. Dependencies also moved from the November baseline: React
19.2.6 to 19.3.1, published BetterSVG 0.4.2 to 0.5.1, react-svg 19.2.7 to
19.2.8, and Node 26.13.1 to 26.15.1. All fixture builds now import the
browser-side hydration probe from `react-dom/server`, adding substantially to
emitted JavaScript and making bundle bytes incomparable to earlier baselines;
bundle comparisons within this run remain like-for-like. Hydration HTML is
generated with browser-side `renderToString`, not Node SSR or server rendering.
Build sizes also include the benchmark controller and React.

All 152 capability cases rendered. The two SVGO-enabled BetterSVG profiles
each left one caller-gradient reference unresolved, and optimized SVGR did the
same while also leaving one accessible label unresolved; inspect the capability
table in `report.md` before treating any optimizer change as compatible. Frame-stalled
samples remain in the raw JSON. Low-millisecond grid medians and single
first-use samples are noisy, and one desktop matrix cannot attribute a
browser change to a specific package PR or extrapolate to mobile, other browser
engines, or slower networks.
