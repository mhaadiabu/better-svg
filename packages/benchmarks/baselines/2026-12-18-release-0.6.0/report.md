# React SVG benchmark pilot

Library source commit: 05aa4d39f943c3d51d5a32136fa1ee25a677ad2e.
Better SVG published: 0.5.1. Workspace: 0.6.0.
Fixture hash: 23e11aeab544366a17e6a97436d27bd77462868275a0935bd928c360235ed862.
Environment: Intel(R) Core(TM) i7-4600U CPU @ 2.10GHz on linux, 4 logical CPUs, Node v26.15.1.
Browser: Headless Chromium 159.0.0.0 at 1200 × 720, collected 2026-12-19T01:34:06.370Z.

This is a local desktop pilot, not a universal ranking. Build sizes include the benchmark controller, React, and the browser hydration probe's react-dom/server import. Runtime URL profiles also emit separate SVG assets. Emitted deployment size is not the same as bytes fetched for one scenario. Timings do not include SVG package compilation or fixture generation. SVGR compilation and optimization run inside each Vite build and development transform. The unique-100 workload samples evenly across every timing input, including generated complex fixtures when present.

## Production output and Node SSR

| Profile | Emitted gzip bytes | Build median ms | Dev entry-ready median ms | Edit-transform median ms | SSR SVGs / 100 | Eligible SSR median ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| released-raw | 170161 | 321.42 | 202.80 | 72.61 | 0 | unsupported |
| released-precompiled | 198198 | 597.82 | 197.86 | 62.99 | 0 | unsupported |
| released-url | 186527 | 305.49 | 155.13 | unsupported | 0 | unsupported |
| better-raw | 170920 | 199.01 | 186.32 | 99.18 | 0 | unsupported |
| better-current | 170841 | 724.77 | 176.17 | 764.70 | 0 | unsupported |
| better-narrow | 170867 | 361.50 | 236.01 | 385.97 | 0 | unsupported |
| better-precompiled | 198941 | 446.56 | 176.82 | 239.21 | 0 | unsupported |
| better-precompiled-current | 198830 | 754.16 | 227.27 | 1209.08 | 0 | unsupported |
| better-precompiled-narrow | 198890 | 564.27 | 185.74 | 356.18 | 0 | unsupported |
| better-tree | 170961 | 299.92 | 201.05 | 284.23 | 0 | unsupported |
| better-static | 167133 | 366.06 | 210.61 | 72.33 | 100 | 0.72 |
| better-static-content | 170961 | 310.20 | 203.54 | 80.33 | 100 | 1.09 |
| svgr-raw | 163350 | 940.49 | 204.13 | 63.07 | 100 | 1.29 |
| svgr-optimized | 156363 | 1355.43 | 184.85 | 58.21 | 100 | 0.55 |
| unplugin-icons | 163803 | 1165.80 | 222.04 | unsupported | 100 | 0.78 |
| inline | 159635 | 191.65 | 172.69 | unsupported | 100 | 0.24 |
| better-url | 187285 | 528.94 | 203.09 | unsupported | 0 | unsupported |
| react-svg | 179981 | 248.84 | 177.94 | unsupported | 0 | unsupported |
| react-inlinesvg | 184058 | 223.48 | 178.48 | unsupported | 0 | unsupported |

## JavaScript delivery

Gzip bytes include React, the page code, and the browser hydration probe. Initial bytes include every statically imported chunk. Emitted bytes also include deferred chunks. The sparse page uses one icon from the same discovery directory as the full matrix.

| Profile | Full initial JS | Full emitted JS | One-icon initial JS | One-icon emitted JS |
| --- | ---: | ---: | ---: | ---: |
| released-raw | 169879 | 169879 | 80311 | 105937 |
| released-precompiled | 197911 | 197911 | 80417 | 135547 |
| released-url | 141954 | 141954 | 78094 | 78094 |
| better-raw | 170640 | 170640 | 81052 | 106676 |
| better-current | 170561 | 170561 | 81054 | 106636 |
| better-narrow | 170586 | 170586 | 81053 | 106658 |
| better-precompiled | 198658 | 198658 | 81164 | 136288 |
| better-precompiled-current | 198543 | 198543 | 81163 | 136108 |
| better-precompiled-narrow | 198601 | 198601 | 81166 | 136181 |
| better-tree | 170683 | 170683 | 80730 | 106953 |
| better-static | 166851 | 166851 | 72354 | 72354 |
| better-static-content | 170674 | 170674 | 72433 | 72433 |
| svgr-raw | 163073 | 163073 | 68153 | 68153 |
| svgr-optimized | 156080 | 156080 | 68135 | 68135 |
| unplugin-icons | 163520 | 163520 | 68227 | 68227 |
| inline | 159358 | 159358 | 68051 | 68051 |
| better-url | 142714 | 142714 | 78863 | 78863 |
| react-svg | 135412 | 135412 | 71388 | 71388 |
| react-inlinesvg | 139486 | 139486 | 75527 | 75527 |

Node timing uses fresh Vite worker processes for development measurements. The filesystem cache is uncontrolled. Edit-transform timing explicitly invalidates the affected module after writing one generated SVG and waits for transformed output. It is not browser HMR, React update latency, or page reload latency. Build timing uses rotated adapter order in one Node process, so process and library import caches can be warm. SSR measures React serialization, not HTTP TTFB.

## Browser warm remounts

| Profile | Scenario | Valid warm samples | Ready median / p95 ms | Paint-opportunity median / p95 ms | Update commit median ms | Hydration commit median / p95 ms | Hydration errors | First-use ready ms | First-use resource entries / transferred responses / bytes | Warm median resource loads |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| released-raw | one | 15/15 | 0.60 / 1.30 | 32.90 / 33.60 | 0.20 | n/a | 0 | 2.00 | 0 / 0 / 0 | 0.00 |
| released-precompiled | one | 15/15 | 0.80 / 1.00 | 32.90 / 33.20 | 0.40 | n/a | 0 | 1.10 | 0 / 0 / 0 | 0.00 |
| released-url | one | 15/15 | 0.90 / 1.50 | 32.90 / 33.30 | 0.40 | n/a | 0 | 6.00 | 1 / 1 / 595 | 0.00 |
| better-raw | one | 15/15 | 0.80 / 1.20 | 32.80 / 33.50 | 0.30 | n/a | 0 | 1.40 | 0 / 0 / 0 | 0.00 |
| better-current | one | 15/15 | 0.90 / 1.40 | 32.80 / 33.50 | 0.40 | n/a | 0 | 1.20 | 0 / 0 / 0 | 0.00 |
| better-narrow | one | 15/15 | 0.90 / 1.20 | 32.80 / 33.60 | 0.40 | n/a | 0 | 1.50 | 0 / 0 / 0 | 0.00 |
| better-precompiled | one | 15/15 | 0.50 / 1.10 | 32.90 / 33.80 | 0.20 | n/a | 0 | 1.00 | 0 / 0 / 0 | 0.00 |
| better-precompiled-current | one | 15/15 | 0.80 / 1.00 | 32.80 / 33.50 | 0.40 | n/a | 0 | 0.90 | 0 / 0 / 0 | 0.00 |
| better-precompiled-narrow | one | 15/15 | 0.50 / 1.50 | 33.10 / 37.20 | 0.20 | n/a | 0 | 1.10 | 0 / 0 / 0 | 0.00 |
| better-tree | one | 15/15 | 0.90 / 1.10 | 32.80 / 33.50 | 0.40 | n/a | 0 | 2.30 | 0 / 0 / 0 | 0.00 |
| better-static | one | 15/15 | 0.80 / 1.10 | 32.90 / 33.60 | 0.50 | 0.40 / 0.50 | 0 | 1.40 | 0 / 0 / 0 | 0.00 |
| better-static-content | one | 15/15 | 0.70 / 1.20 | 32.80 / 33.50 | 0.60 | 0.30 / 0.70 | 0 | 1.00 | 0 / 0 / 0 | 0.00 |
| svgr-raw | one | 15/15 | 0.30 / 0.70 | 33.10 / 33.60 | 0.20 | 0.20 / 0.40 | 0 | 0.90 | 0 / 0 / 0 | 0.00 |
| svgr-optimized | one | 15/15 | 0.30 / 0.80 | 33.10 / 33.60 | 0.20 | 0.10 / 0.40 | 0 | 1.10 | 0 / 0 / 0 | 0.00 |
| unplugin-icons | one | 15/15 | 0.60 / 0.80 | 33.00 / 33.40 | 0.40 | 0.20 / 0.30 | 0 | 1.00 | 0 / 0 / 0 | 0.00 |
| inline | one | 15/15 | 0.50 / 0.80 | 32.90 / 33.70 | 0.40 | 0.10 / 0.40 | 0 | 0.90 | 0 / 0 / 0 | 0.00 |
| better-url | one | 15/15 | 0.40 / 0.80 | 33.00 / 33.50 | 0.20 | n/a | 0 | 4.30 | 1 / 1 / 595 | 0.00 |
| react-svg | one | 15/15 | 1.60 / 3.40 | 33.00 / 33.30 | 0.30 | n/a | 0 | 4.00 | 1 / 1 / 595 | 0.00 |
| react-inlinesvg | one | 15/15 | 0.70 / 1.40 | 33.00 / 33.60 | 0.40 | 0.50 / 0.90 | 0 | 4.60 | 1 / 1 / 595 | 0.00 |
| released-precompiled | grid-24 | 15/15 | 2.50 / 7.80 | 32.70 / 33.90 | 0.40 | n/a | 0 | 3.40 | 0 / 0 / 0 | 0.00 |
| released-url | grid-24 | 15/15 | 5.60 / 9.00 | 32.70 / 33.60 | 1.20 | n/a | 0 | 22.90 | 8 / 8 / 5182 | 0.00 |
| better-raw | grid-24 | 15/15 | 5.20 / 7.10 | 32.60 / 33.20 | 1.10 | n/a | 0 | 6.80 | 0 / 0 / 0 | 0.00 |
| better-current | grid-24 | 15/15 | 4.60 / 7.20 | 32.50 / 33.50 | 1.30 | n/a | 0 | 9.60 | 0 / 0 / 0 | 0.00 |
| better-narrow | grid-24 | 15/15 | 4.50 / 7.70 | 32.50 / 33.60 | 1.20 | n/a | 0 | 7.80 | 0 / 0 / 0 | 0.00 |
| better-precompiled | grid-24 | 15/15 | 4.70 / 7.50 | 32.50 / 33.60 | 1.20 | n/a | 0 | 3.00 | 0 / 0 / 0 | 0.00 |
| better-precompiled-current | grid-24 | 15/15 | 4.90 / 7.80 | 32.60 / 33.20 | 1.10 | n/a | 0 | 3.10 | 0 / 0 / 0 | 0.00 |
| better-precompiled-narrow | grid-24 | 15/15 | 4.40 / 7.60 | 32.80 / 33.40 | 1.10 | n/a | 0 | 3.40 | 0 / 0 / 0 | 0.00 |
| better-tree | grid-24 | 15/15 | 4.80 / 6.80 | 32.70 / 33.00 | 1.20 | n/a | 0 | 10.60 | 0 / 0 / 0 | 0.00 |
| better-static | grid-24 | 15/15 | 4.30 / 6.20 | 32.50 / 33.10 | 1.60 | 1.20 / 2.20 | 0 | 5.60 | 0 / 0 / 0 | 0.00 |
| better-static-content | grid-24 | 15/15 | 4.10 / 4.70 | 32.60 / 33.00 | 1.50 | 1.00 / 2.10 | 0 | 4.00 | 0 / 0 / 0 | 0.00 |
| svgr-raw | grid-24 | 15/15 | 2.00 / 3.30 | 32.40 / 51.40 | 0.90 | 0.40 / 2.00 | 0 | 2.10 | 0 / 0 / 0 | 0.00 |
| svgr-optimized | grid-24 | 15/15 | 0.90 / 2.80 | 32.90 / 33.50 | 0.50 | 0.30 / 0.80 | 0 | 1.90 | 0 / 0 / 0 | 0.00 |
| unplugin-icons | grid-24 | 15/15 | 1.00 / 2.80 | 32.80 / 33.40 | 0.90 | 0.40 / 1.70 | 0 | 2.20 | 0 / 0 / 0 | 0.00 |
| inline | grid-24 | 15/15 | 1.30 / 2.80 | 33.00 / 33.30 | 0.40 | 0.30 / 1.10 | 0 | 3.20 | 0 / 0 / 0 | 0.00 |
| better-url | grid-24 | 15/15 | 2.80 / 7.40 | 32.70 / 33.30 | 0.70 | n/a | 0 | 18.50 | 8 / 8 / 5182 | 0.00 |
| react-svg | grid-24 | 15/15 | 8.30 / 10.10 | 32.80 / 33.10 | 0.50 | n/a | 0 | 23.60 | 8 / 8 / 5182 | 0.00 |
| react-inlinesvg | grid-24 | 15/15 | 7.10 / 13.80 | 32.70 / 33.10 | 1.30 | 4.90 / 10.10 | 0 | 115.50 | 8 / 8 / 5182 | 0.00 |
| released-raw | grid-24 | 15/15 | 5.10 / 8.70 | 32.60 / 33.30 | 1.20 | n/a | 0 | 4.90 | 0 / 0 / 0 | 0.00 |
| released-url | repeated-1000 | 15/15 | 70.80 / 119.50 | 110.10 / 164.40 | 16.50 | n/a | 0 | 123.30 | 1 / 1 / 595 | 0.00 |
| better-raw | repeated-1000 | 15/15 | 118.50 / 212.80 | 187.20 / 324.30 | 25.30 | n/a | 0 | 103.60 | 0 / 0 / 0 | 0.00 |
| better-current | repeated-1000 | 15/15 | 111.00 / 253.50 | 187.80 / 360.60 | 31.30 | n/a | 0 | 106.30 | 0 / 0 / 0 | 0.00 |
| better-narrow | repeated-1000 | 15/15 | 102.80 / 203.30 | 171.30 / 263.00 | 25.60 | n/a | 0 | 198.50 | 0 / 0 / 0 | 0.00 |
| better-precompiled | repeated-1000 | 15/15 | 93.80 / 137.50 | 173.10 / 223.10 | 26.40 | n/a | 0 | 141.00 | 0 / 0 / 0 | 0.00 |
| better-precompiled-current | repeated-1000 | 15/15 | 99.80 / 194.70 | 173.30 / 284.70 | 28.60 | n/a | 0 | 148.50 | 0 / 0 / 0 | 0.00 |
| better-precompiled-narrow | repeated-1000 | 15/15 | 101.90 / 207.10 | 177.90 / 262.30 | 29.50 | n/a | 0 | 160.30 | 0 / 0 / 0 | 0.00 |
| better-tree | repeated-1000 | 15/15 | 91.10 / 258.60 | 158.60 / 336.10 | 28.30 | n/a | 0 | 132.70 | 0 / 0 / 0 | 0.00 |
| better-static | repeated-1000 | 15/15 | 82.50 / 108.80 | 146.30 / 194.20 | 28.60 | 21.30 / 47.30 | 0 | 109.90 | 0 / 0 / 0 | 0.00 |
| better-static-content | repeated-1000 | 15/15 | 100.40 / 143.70 | 187.70 / 231.30 | 38.00 | 20.70 / 39.10 | 0 | 113.50 | 0 / 0 / 0 | 0.00 |
| svgr-raw | repeated-1000 | 15/15 | 49.90 / 69.70 | 118.90 / 153.40 | 24.70 | 7.10 / 17.20 | 0 | 116.50 | 0 / 0 / 0 | 0.00 |
| svgr-optimized | repeated-1000 | 15/15 | 43.20 / 59.80 | 109.20 / 169.50 | 20.70 | 7.90 / 12.90 | 0 | 29.10 | 0 / 0 / 0 | 0.00 |
| unplugin-icons | repeated-1000 | 15/15 | 51.70 / 77.90 | 126.00 / 173.70 | 21.20 | 9.70 / 14.30 | 0 | 55.80 | 0 / 0 / 0 | 0.00 |
| inline | repeated-1000 | 15/15 | 69.10 / 158.70 | 125.20 / 288.70 | 15.20 | 7.80 / 22.20 | 0 | 77.50 | 0 / 0 / 0 | 0.00 |
| better-url | repeated-1000 | 15/15 | 115.80 / 191.80 | 184.40 / 274.90 | 28.10 | n/a | 0 | 306.60 | 1 / 1 / 595 | 0.00 |
| react-svg | repeated-1000 | 15/15 | 496.80 / 824.30 | 605.30 / 922.10 | 22.60 | n/a | 0 | 428.70 | 1 / 1 / 595 | 0.00 |
| react-inlinesvg | repeated-1000 | 15/15 | 305.60 / 609.00 | 389.10 / 699.30 | 41.10 | 195.90 / 380.80 | 0 | 1265.20 | 1 / 1 / 595 | 0.00 |
| released-raw | repeated-1000 | 15/15 | 104.20 / 217.30 | 184.90 / 386.20 | 28.00 | n/a | 0 | 140.00 | 0 / 0 / 0 | 0.00 |
| released-precompiled | repeated-1000 | 15/15 | 103.10 / 181.70 | 171.00 / 252.50 | 27.60 | n/a | 0 | 113.70 | 0 / 0 / 0 | 0.00 |
| better-raw | unique-100 | 15/15 | 75.80 / 120.30 | 180.50 / 274.60 | 4.20 | n/a | 0 | 253.60 | 0 / 0 / 0 | 0.00 |
| better-current | unique-100 | 15/15 | 60.60 / 131.80 | 166.40 / 213.50 | 3.30 | n/a | 0 | 251.20 | 0 / 0 / 0 | 0.00 |
| better-narrow | unique-100 | 15/15 | 55.00 / 103.80 | 152.20 / 246.10 | 3.00 | n/a | 0 | 171.90 | 0 / 0 / 0 | 0.00 |
| better-precompiled | unique-100 | 15/15 | 32.40 / 105.20 | 87.60 / 179.80 | 1.70 | n/a | 0 | 106.60 | 0 / 0 / 0 | 0.00 |
| better-precompiled-current | unique-100 | 15/15 | 38.90 / 139.10 | 105.30 / 320.00 | 1.90 | n/a | 0 | 44.90 | 0 / 0 / 0 | 0.00 |
| better-precompiled-narrow | unique-100 | 15/15 | 41.80 / 87.50 | 106.40 / 204.50 | 1.80 | n/a | 0 | 62.00 | 0 / 0 / 0 | 0.00 |
| better-tree | unique-100 | 15/15 | 34.10 / 74.20 | 91.60 / 140.30 | 1.50 | n/a | 0 | 70.60 | 0 / 0 / 0 | 0.00 |
| better-static | unique-100 | 15/15 | 36.60 / 129.90 | 99.10 / 231.60 | 2.20 | 7.50 / 20.50 | 0 | 61.00 | 0 / 0 / 0 | 0.00 |
| better-static-content | unique-100 | 15/15 | 37.90 / 105.70 | 96.90 / 206.30 | 1.90 | 9.10 / 36.60 | 0 | 48.50 | 0 / 0 / 0 | 0.00 |
| svgr-raw | unique-100 | 15/15 | 27.60 / 51.50 | 85.70 / 155.50 | 6.20 | 9.60 / 29.30 | 0 | 83.70 | 0 / 0 / 0 | 0.00 |
| svgr-optimized | unique-100 | 15/15 | 19.00 / 26.50 | 72.90 / 86.00 | 3.90 | 7.20 / 27.60 | 0 | 57.40 | 0 / 0 / 0 | 0.00 |
| unplugin-icons | unique-100 | 15/15 | 24.40 / 53.10 | 74.40 / 113.90 | 5.40 | 6.90 / 11.80 | 0 | 38.70 | 0 / 0 / 0 | 0.00 |
| inline | unique-100 | 15/15 | 19.50 / 46.70 | 75.70 / 131.70 | 1.20 | 0.80 / 1.30 | 0 | 23.70 | 0 / 0 / 0 | 0.00 |
| better-url | unique-100 | 15/15 | 35.40 / 60.30 | 100.50 / 136.60 | 1.60 | n/a | 0 | 290.40 | 100 / 100 / 238705 | 0.00 |
| react-svg | unique-100 | 15/15 | 69.00 / 170.50 | 121.80 / 261.00 | 1.30 | n/a | 0 | 333.50 | 100 / 100 / 238705 | 0.00 |
| react-inlinesvg | unique-100 | 15/15 | 93.00 / 121.10 | 153.50 / 184.80 | 3.50 | 70.70 / 93.70 | 0 | 364.30 | 100 / 100 / 238705 | 0.00 |
| released-raw | unique-100 | 15/15 | 42.80 / 88.00 | 94.70 / 196.40 | 1.90 | n/a | 0 | 124.50 | 0 / 0 / 0 | 0.00 |
| released-precompiled | unique-100 | 15/15 | 42.60 / 102.40 | 104.40 / 172.80 | 2.00 | n/a | 0 | 65.40 | 0 / 0 / 0 | 0.00 |
| released-url | unique-100 | 15/15 | 42.60 / 123.70 | 100.90 / 243.90 | 1.80 | n/a | 0 | 316.70 | 100 / 100 / 238705 | 0.00 |
| better-current | zero-complex-24 | 15/15 | 47.20 / 96.10 | 218.80 / 355.60 | 0.90 | n/a | 0 | 57.70 | 0 / 0 / 0 | 0.00 |
| better-narrow | zero-complex-24 | 15/15 | 49.00 / 179.80 | 210.40 / 578.40 | 0.70 | n/a | 0 | 63.60 | 0 / 0 / 0 | 0.00 |
| better-precompiled | zero-complex-24 | 15/15 | 44.10 / 119.70 | 199.60 / 450.00 | 0.70 | n/a | 0 | 45.60 | 0 / 0 / 0 | 0.00 |
| better-precompiled-current | zero-complex-24 | 15/15 | 45.70 / 83.70 | 202.40 / 352.90 | 0.50 | n/a | 0 | 55.90 | 0 / 0 / 0 | 0.00 |
| better-precompiled-narrow | zero-complex-24 | 15/15 | 47.90 / 121.20 | 205.00 / 332.80 | 0.50 | n/a | 0 | 43.00 | 0 / 0 / 0 | 0.00 |
| better-tree | zero-complex-24 | 15/15 | 69.10 / 135.20 | 279.90 / 568.40 | 1.10 | n/a | 0 | 70.40 | 0 / 0 / 0 | 0.00 |
| better-static | zero-complex-24 | 15/15 | 61.80 / 103.50 | 303.80 / 393.40 | 1.20 | 1.00 / 6.50 | 0 | 42.00 | 0 / 0 / 0 | 0.00 |
| better-static-content | zero-complex-24 | 15/15 | 59.20 / 140.90 | 279.00 / 723.00 | 1.00 | 0.90 / 21.50 | 0 | 54.30 | 0 / 0 / 0 | 0.00 |
| svgr-raw | zero-complex-24 | 15/15 | 76.70 / 179.90 | 323.60 / 614.10 | 19.60 | 32.30 / 142.10 | 0 | 93.00 | 0 / 0 / 0 | 0.00 |
| svgr-optimized | zero-complex-24 | 15/15 | 64.10 / 152.00 | 292.50 / 604.10 | 15.10 | 32.10 / 121.50 | 0 | 105.20 | 0 / 0 / 0 | 0.00 |
| unplugin-icons | zero-complex-24 | 15/15 | 65.20 / 81.20 | 265.00 / 294.50 | 15.10 | 29.00 / 45.30 | 0 | 104.10 | 0 / 0 / 0 | 0.00 |
| inline | zero-complex-24 | 15/15 | 72.50 / 133.70 | 348.00 / 570.00 | 0.50 | 0.50 / 4.20 | 0 | 55.80 | 0 / 0 / 0 | 0.00 |
| better-url | zero-complex-24 | 15/15 | 99.50 / 148.10 | 399.70 / 665.50 | 1.40 | n/a | 0 | 82.40 | 1 / 1 / 25258 | 0.00 |
| react-svg | zero-complex-24 | 15/15 | 383.90 / 717.80 | 493.10 / 915.60 | 0.90 | n/a | 0 | 336.60 | 1 / 1 / 25258 | 0.00 |
| react-inlinesvg | zero-complex-24 | 15/15 | 415.70 / 681.00 | 679.60 / 1339.10 | 12.20 | 387.80 / 663.70 | 0 | 721.80 | 1 / 1 / 25258 | 0.00 |
| released-raw | zero-complex-24 | 15/15 | 83.00 / 270.10 | 385.80 / 704.70 | 1.20 | n/a | 0 | 128.90 | 0 / 0 / 0 | 0.00 |
| released-precompiled | zero-complex-24 | 15/15 | 89.80 / 211.00 | 472.90 / 551.40 | 1.20 | n/a | 0 | 124.20 | 0 / 0 / 0 | 0.00 |
| released-url | zero-complex-24 | 15/15 | 116.30 / 192.60 | 408.30 / 566.50 | 1.70 | n/a | 0 | 143.40 | 1 / 1 / 25258 | 0.00 |
| better-raw | zero-complex-24 | 15/15 | 96.70 / 264.90 | 395.50 / 727.20 | 1.30 | n/a | 0 | 135.10 | 0 / 0 / 0 | 0.00 |
| better-narrow | sparse-complex-24 | 14/15 | 139.10 / 275.10 | 845.90 / 1193.90 | 1.30 | n/a | 0 | 160.60 | 0 / 0 / 0 | 0.00 |
| better-precompiled | sparse-complex-24 | 14/15 | 140.20 / 264.90 | 832.40 / 1213.10 | 1.10 | n/a | 0 | 117.30 | 0 / 0 / 0 | 0.00 |
| better-precompiled-current | sparse-complex-24 | 12/15 | 141.50 / 477.90 | 856.00 / 1258.60 | 1.40 | n/a | 0 | 103.90 | 0 / 0 / 0 | 0.00 |
| better-precompiled-narrow | sparse-complex-24 | 15/15 | 137.70 / 293.40 | 779.90 / 1499.90 | 1.30 | n/a | 0 | 128.60 | 0 / 0 / 0 | 0.00 |
| better-tree | sparse-complex-24 | 14/15 | 118.80 / 310.50 | 837.10 / 1108.30 | 1.50 | n/a | 0 | 191.50 | 0 / 0 / 0 | 0.00 |
| better-static | sparse-complex-24 | 15/15 | 150.60 / 259.90 | 786.90 / 1172.90 | 1.80 | 31.50 / 41.50 | 0 | 97.70 | 0 / 0 / 0 | 0.00 |
| better-static-content | sparse-complex-24 | 15/15 | 142.00 / 305.50 | 773.00 / 1553.40 | 1.80 | 26.70 / 46.20 | 0 | 115.80 | 0 / 0 / 0 | 0.00 |
| svgr-raw | sparse-complex-24 | 15/15 | 105.60 / 171.80 | 585.90 / 751.40 | 39.10 | 62.30 / 123.40 | 0 | 117.70 | 0 / 0 / 0 | 0.00 |
| svgr-optimized | sparse-complex-24 | 15/15 | 94.80 / 218.00 | 605.40 / 827.40 | 30.30 | 54.50 / 103.00 | 0 | 129.50 | 0 / 0 / 0 | 0.00 |
| unplugin-icons | sparse-complex-24 | 15/15 | 90.30 / 250.30 | 526.80 / 914.30 | 29.60 | 64.70 / 103.00 | 0 | 316.00 | 0 / 0 / 0 | 0.00 |
| inline | sparse-complex-24 | 15/15 | 30.00 / 46.00 | 268.00 / 406.20 | 0.40 | 0.40 / 4.30 | 0 | 44.60 | 0 / 0 / 0 | 0.00 |
| better-url | sparse-complex-24 | 15/15 | 49.40 / 120.60 | 427.40 / 514.00 | 0.60 | n/a | 0 | 102.50 | 1 / 1 / 25487 | 0.00 |
| react-svg | sparse-complex-24 | 15/15 | 98.20 / 156.40 | 451.50 / 620.90 | 0.40 | n/a | 0 | 89.30 | 1 / 1 / 25487 | 0.00 |
| react-inlinesvg | sparse-complex-24 | 15/15 | 187.00 / 264.10 | 422.00 / 533.20 | 1.40 | 178.70 / 373.40 | 0 | 380.30 | 1 / 1 / 25487 | 0.00 |
| released-raw | sparse-complex-24 | 15/15 | 80.40 / 159.90 | 431.90 / 611.00 | 0.60 | n/a | 0 | 99.40 | 0 / 0 / 0 | 0.00 |
| released-precompiled | sparse-complex-24 | 15/15 | 76.20 / 158.70 | 445.70 / 643.50 | 0.60 | n/a | 0 | 85.70 | 0 / 0 / 0 | 0.00 |
| released-url | sparse-complex-24 | 15/15 | 90.40 / 195.30 | 444.40 / 668.20 | 0.80 | n/a | 0 | 122.30 | 1 / 1 / 25487 | 0.00 |
| better-raw | sparse-complex-24 | 15/15 | 47.70 / 173.20 | 425.50 / 507.70 | 0.60 | n/a | 0 | 69.00 | 0 / 0 / 0 | 0.00 |
| better-current | sparse-complex-24 | 15/15 | 48.90 / 129.00 | 402.30 / 600.80 | 0.70 | n/a | 0 | 55.30 | 0 / 0 / 0 | 0.00 |
| better-precompiled | dense-complex-24 | 15/15 | 540.70 / 710.80 | 1238.20 / 1596.80 | 0.80 | n/a | 0 | 618.30 | 0 / 0 / 0 | 0.00 |
| better-precompiled-current | dense-complex-24 | 15/15 | 515.90 / 907.70 | 1204.30 / 1682.90 | 0.80 | n/a | 0 | 747.10 | 0 / 0 / 0 | 0.00 |
| better-precompiled-narrow | dense-complex-24 | 15/15 | 537.70 / 953.00 | 1267.40 / 1747.90 | 0.70 | n/a | 0 | 572.00 | 0 / 0 / 0 | 0.00 |
| better-tree | dense-complex-24 | 15/15 | 545.30 / 1183.10 | 1232.60 / 1864.90 | 0.70 | n/a | 0 | 541.90 | 0 / 0 / 0 | 0.00 |
| better-static | dense-complex-24 | 15/15 | 507.50 / 597.10 | 1209.00 / 1409.40 | 1.20 | 158.60 / 205.30 | 0 | 504.70 | 0 / 0 / 0 | 0.00 |
| better-static-content | dense-complex-24 | 15/15 | 502.40 / 807.70 | 1195.90 / 1515.40 | 1.30 | 147.60 / 215.80 | 0 | 506.10 | 0 / 0 / 0 | 0.00 |
| svgr-raw | dense-complex-24 | 15/15 | 372.00 / 513.30 | 1077.30 / 1261.70 | 111.10 | 160.60 / 221.00 | 0 | 443.30 | 0 / 0 / 0 | 0.00 |
| svgr-optimized | dense-complex-24 | 15/15 | 265.00 / 400.70 | 859.90 / 1310.40 | 67.50 | 72.40 / 143.30 | 0 | 295.80 | 0 / 0 / 0 | 0.00 |
| unplugin-icons | dense-complex-24 | 15/15 | 365.30 / 400.10 | 1047.10 / 1432.10 | 161.90 | 148.30 / 242.40 | 0 | 387.70 | 0 / 0 / 0 | 0.00 |
| inline | dense-complex-24 | 15/15 | 273.40 / 405.90 | 995.90 / 1120.70 | 0.60 | 0.30 / 7.10 | 0 | 320.70 | 0 / 0 / 0 | 0.00 |
| better-url | dense-complex-24 | 15/15 | 549.80 / 1059.50 | 1351.80 / 2544.00 | 0.80 | n/a | 0 | 558.70 | 1 / 1 / 144818 | 0.00 |
| react-svg | dense-complex-24 | 15/15 | 1451.10 / 1679.50 | 1559.60 / 1764.60 | 0.40 | n/a | 0 | 1233.80 | 1 / 1 / 144818 | 0.00 |
| react-inlinesvg | dense-complex-24 | 15/15 | 1137.90 / 1255.90 | 1779.60 / 2050.70 | 14.30 | 1051.50 / 1268.70 | 0 | 2174.60 | 1 / 1 / 144818 | 0.00 |
| released-raw | dense-complex-24 | 15/15 | 634.20 / 1040.20 | 1353.90 / 1889.20 | 0.60 | n/a | 0 | 638.80 | 0 / 0 / 0 | 0.00 |
| released-precompiled | dense-complex-24 | 15/15 | 579.10 / 735.00 | 1256.50 / 1533.80 | 0.70 | n/a | 0 | 780.60 | 0 / 0 / 0 | 0.00 |
| released-url | dense-complex-24 | 15/15 | 569.20 / 679.90 | 1227.30 / 1565.70 | 0.80 | n/a | 0 | 1304.10 | 1 / 1 / 144818 | 0.00 |
| better-raw | dense-complex-24 | 15/15 | 499.90 / 795.10 | 1133.40 / 1574.90 | 0.70 | n/a | 0 | 500.00 | 0 / 0 / 0 | 0.00 |
| better-current | dense-complex-24 | 15/15 | 478.80 / 609.00 | 1130.80 / 1568.40 | 0.60 | n/a | 0 | 517.20 | 0 / 0 / 0 | 0.00 |
| better-narrow | dense-complex-24 | 15/15 | 484.40 / 591.60 | 1152.80 / 1525.90 | 0.60 | n/a | 0 | 517.10 | 0 / 0 / 0 | 0.00 |

## Document-cold first use

Each document-cold row summarizes 15 fresh documents with a new module graph and React root. HTTP, browser-process, and operating-system caches remain warm; these are not network-cold measurements. Each document contributes one first-use sample.

| Profile | Scenario | Valid cold samples | Cold ready median / p95 ms | Cold update median ms | Cold hydration median ms | Frame stalls / timeouts | Hydration errors |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| released-raw | one | 15/15 | 1.40 / 11.20 | 0.30 | n/a | 0 / 0 | 0 |
| released-precompiled | one | 15/15 | 1.20 / 10.60 | 0.30 | n/a | 0 / 0 | 0 |
| released-url | one | 15/15 | 5.20 / 26.00 | 0.30 | n/a | 0 / 0 | 0 |
| better-raw | one | 15/15 | 1.50 / 9.70 | 0.40 | n/a | 0 / 0 | 0 |
| better-current | one | 15/15 | 2.00 / 17.20 | 0.40 | n/a | 0 / 0 | 0 |
| better-narrow | one | 15/15 | 1.50 / 20.70 | 0.40 | n/a | 0 / 0 | 0 |
| better-precompiled | one | 15/15 | 1.20 / 8.50 | 0.30 | n/a | 0 / 0 | 0 |
| better-precompiled-current | one | 15/15 | 1.20 / 8.70 | 0.30 | n/a | 0 / 0 | 0 |
| better-precompiled-narrow | one | 15/15 | 1.10 / 8.50 | 0.20 | n/a | 0 / 0 | 0 |
| better-tree | one | 15/15 | 1.80 / 9.60 | 0.30 | n/a | 0 / 0 | 0 |
| better-static | one | 15/15 | 1.80 / 15.00 | 0.70 | 0.50 | 0 / 0 | 0 |
| better-static-content | one | 15/15 | 1.60 / 9.00 | 1.10 | 0.50 | 0 / 0 | 0 |
| svgr-raw | one | 15/15 | 1.80 / 6.30 | 0.70 | 0.30 | 0 / 0 | 0 |
| svgr-optimized | one | 15/15 | 0.90 / 6.60 | 0.30 | 0.30 | 0 / 0 | 0 |
| unplugin-icons | one | 15/15 | 1.30 / 11.80 | 0.50 | 0.30 | 0 / 0 | 0 |
| inline | one | 15/15 | 1.00 / 9.60 | 0.40 | 0.30 | 0 / 0 | 0 |
| better-url | one | 15/15 | 4.80 / 13.90 | 0.30 | n/a | 0 / 0 | 0 |
| react-svg | one | 15/15 | 4.70 / 17.20 | 0.40 | n/a | 0 / 0 | 0 |
| react-inlinesvg | one | 15/15 | 6.80 / 21.10 | 0.60 | 0.40 | 0 / 0 | 0 |
| released-precompiled | grid-24 | 15/15 | 3.50 / 4.90 | 0.90 | n/a | 0 / 0 | 0 |
| released-url | grid-24 | 15/15 | 17.40 / 20.20 | 0.90 | n/a | 0 / 0 | 0 |
| better-raw | grid-24 | 15/15 | 7.10 / 14.00 | 1.60 | n/a | 0 / 0 | 0 |
| better-current | grid-24 | 15/15 | 5.30 / 10.10 | 1.10 | n/a | 0 / 0 | 0 |
| better-narrow | grid-24 | 15/15 | 6.90 / 9.30 | 1.70 | n/a | 0 / 0 | 0 |
| better-precompiled | grid-24 | 15/15 | 3.20 / 6.70 | 1.10 | n/a | 0 / 0 | 0 |
| better-precompiled-current | grid-24 | 15/15 | 3.20 / 3.60 | 0.90 | n/a | 0 / 0 | 0 |
| better-precompiled-narrow | grid-24 | 15/15 | 3.20 / 5.60 | 1.00 | n/a | 0 / 0 | 0 |
| better-tree | grid-24 | 15/15 | 5.30 / 9.10 | 1.70 | n/a | 0 / 0 | 0 |
| better-static | grid-24 | 15/15 | 4.30 / 6.80 | 2.60 | 1.40 | 0 / 0 | 0 |
| better-static-content | grid-24 | 15/15 | 4.20 / 6.20 | 2.50 | 1.50 | 0 / 0 | 0 |
| svgr-raw | grid-24 | 15/15 | 3.70 / 5.60 | 1.80 | 0.60 | 0 / 0 | 0 |
| svgr-optimized | grid-24 | 15/15 | 2.00 / 5.60 | 1.20 | 0.60 | 0 / 0 | 0 |
| unplugin-icons | grid-24 | 15/15 | 2.30 / 6.40 | 1.00 | 0.90 | 0 / 0 | 0 |
| inline | grid-24 | 15/15 | 2.40 / 5.60 | 0.80 | 0.50 | 0 / 0 | 0 |
| better-url | grid-24 | 15/15 | 20.60 / 28.10 | 1.40 | n/a | 0 / 0 | 0 |
| react-svg | grid-24 | 15/15 | 19.00 / 24.50 | 1.00 | n/a | 0 / 0 | 0 |
| react-inlinesvg | grid-24 | 15/15 | 117.60 / 120.20 | 1.70 | 5.30 | 0 / 0 | 0 |
| released-raw | grid-24 | 15/15 | 4.60 / 6.90 | 1.80 | n/a | 0 / 0 | 0 |
| released-url | repeated-1000 | 15/15 | 109.00 / 213.20 | 25.30 | n/a | 0 / 0 | 0 |
| better-raw | repeated-1000 | 15/15 | 108.00 / 171.90 | 41.20 | n/a | 0 / 0 | 0 |
| better-current | repeated-1000 | 15/15 | 152.30 / 181.00 | 58.00 | n/a | 0 / 0 | 0 |
| better-narrow | repeated-1000 | 15/15 | 155.80 / 252.60 | 52.60 | n/a | 0 / 0 | 0 |
| better-precompiled | repeated-1000 | 15/15 | 106.90 / 168.00 | 40.50 | n/a | 0 / 0 | 0 |
| better-precompiled-current | repeated-1000 | 15/15 | 141.40 / 173.20 | 52.50 | n/a | 0 / 0 | 0 |
| better-precompiled-narrow | repeated-1000 | 15/15 | 155.60 / 245.40 | 50.00 | n/a | 0 / 0 | 0 |
| better-tree | repeated-1000 | 15/15 | 145.70 / 184.30 | 54.90 | n/a | 0 / 0 | 0 |
| better-static | repeated-1000 | 15/15 | 133.70 / 248.90 | 53.30 | 30.00 | 0 / 0 | 0 |
| better-static-content | repeated-1000 | 15/15 | 135.10 / 195.60 | 59.10 | 29.60 | 0 / 0 | 0 |
| svgr-raw | repeated-1000 | 15/15 | 60.70 / 122.40 | 42.00 | 16.10 | 0 / 0 | 0 |
| svgr-optimized | repeated-1000 | 15/15 | 68.90 / 126.70 | 41.70 | 17.70 | 0 / 0 | 0 |
| unplugin-icons | repeated-1000 | 15/15 | 62.60 / 143.00 | 44.50 | 17.90 | 0 / 0 | 0 |
| inline | repeated-1000 | 15/15 | 94.60 / 155.90 | 42.50 | 15.40 | 0 / 0 | 0 |
| better-url | repeated-1000 | 15/15 | 267.60 / 351.30 | 62.00 | n/a | 0 / 0 | 0 |
| react-svg | repeated-1000 | 15/15 | 512.90 / 629.40 | 41.80 | n/a | 0 / 0 | 0 |
| react-inlinesvg | repeated-1000 | 15/15 | 1344.30 / 1647.60 | 78.80 | 237.90 | 0 / 0 | 0 |
| released-raw | repeated-1000 | 15/15 | 149.70 / 224.90 | 50.40 | n/a | 0 / 0 | 0 |
| released-precompiled | repeated-1000 | 15/15 | 131.90 / 243.80 | 54.10 | n/a | 0 / 0 | 0 |
| better-raw | unique-100 | 15/15 | 185.40 / 280.20 | 6.50 | n/a | 0 / 0 | 0 |
| better-current | unique-100 | 15/15 | 219.80 / 528.30 | 9.90 | n/a | 0 / 0 | 0 |
| better-narrow | unique-100 | 15/15 | 220.00 / 332.30 | 8.70 | n/a | 0 / 0 | 0 |
| better-precompiled | unique-100 | 15/15 | 105.70 / 188.00 | 8.70 | n/a | 0 / 0 | 0 |
| better-precompiled-current | unique-100 | 15/15 | 56.40 / 100.10 | 5.10 | n/a | 0 / 0 | 0 |
| better-precompiled-narrow | unique-100 | 15/15 | 61.10 / 169.90 | 4.90 | n/a | 0 / 0 | 0 |
| better-tree | unique-100 | 15/15 | 73.80 / 222.50 | 6.70 | n/a | 0 / 0 | 0 |
| better-static | unique-100 | 15/15 | 58.70 / 95.50 | 6.80 | 15.90 | 0 / 0 | 0 |
| better-static-content | unique-100 | 15/15 | 57.20 / 110.30 | 6.30 | 14.60 | 0 / 0 | 0 |
| svgr-raw | unique-100 | 15/15 | 43.50 / 83.50 | 19.90 | 17.60 | 0 / 0 | 0 |
| svgr-optimized | unique-100 | 15/15 | 36.60 / 78.00 | 18.20 | 15.60 | 0 / 0 | 0 |
| unplugin-icons | unique-100 | 15/15 | 47.10 / 79.80 | 20.80 | 18.50 | 0 / 0 | 0 |
| inline | unique-100 | 15/15 | 25.80 / 76.60 | 2.40 | 1.80 | 0 / 0 | 0 |
| better-url | unique-100 | 15/15 | 338.40 / 468.00 | 4.70 | n/a | 0 / 0 | 0 |
| react-svg | unique-100 | 15/15 | 325.60 / 476.90 | 3.80 | n/a | 0 / 0 | 0 |
| react-inlinesvg | unique-100 | 15/15 | 325.30 / 419.10 | 8.60 | 102.40 | 0 / 0 | 0 |
| released-raw | unique-100 | 15/15 | 122.90 / 190.10 | 3.80 | n/a | 0 / 0 | 0 |
| released-precompiled | unique-100 | 15/15 | 63.50 / 123.10 | 5.60 | n/a | 0 / 0 | 0 |
| released-url | unique-100 | 15/15 | 349.50 / 477.50 | 4.40 | n/a | 0 / 0 | 0 |
| better-current | zero-complex-24 | 15/15 | 59.40 / 153.90 | 2.00 | n/a | 0 / 0 | 0 |
| better-narrow | zero-complex-24 | 15/15 | 56.80 / 146.50 | 2.10 | n/a | 0 / 0 | 0 |
| better-precompiled | zero-complex-24 | 15/15 | 49.70 / 98.60 | 2.10 | n/a | 0 / 0 | 0 |
| better-precompiled-current | zero-complex-24 | 15/15 | 58.20 / 131.00 | 2.20 | n/a | 0 / 0 | 0 |
| better-precompiled-narrow | zero-complex-24 | 15/15 | 51.50 / 140.00 | 2.20 | n/a | 0 / 0 | 0 |
| better-tree | zero-complex-24 | 15/15 | 71.60 / 127.00 | 2.40 | n/a | 0 / 0 | 0 |
| better-static | zero-complex-24 | 15/15 | 77.50 / 418.50 | 2.10 | 1.50 | 0 / 0 | 0 |
| better-static-content | zero-complex-24 | 15/15 | 71.20 / 116.00 | 2.10 | 1.50 | 0 / 0 | 0 |
| svgr-raw | zero-complex-24 | 15/15 | 99.30 / 330.10 | 52.10 | 55.60 | 0 / 0 | 0 |
| svgr-optimized | zero-complex-24 | 15/15 | 112.20 / 166.90 | 48.60 | 57.50 | 0 / 0 | 0 |
| unplugin-icons | zero-complex-24 | 15/15 | 112.80 / 145.00 | 59.60 | 65.50 | 0 / 0 | 0 |
| inline | zero-complex-24 | 15/15 | 73.10 / 152.60 | 0.90 | 0.80 | 0 / 0 | 0 |
| better-url | zero-complex-24 | 15/15 | 131.20 / 289.70 | 2.50 | n/a | 0 / 0 | 0 |
| react-svg | zero-complex-24 | 15/15 | 380.90 / 914.80 | 2.30 | n/a | 0 / 0 | 0 |
| react-inlinesvg | zero-complex-24 | 15/15 | 732.30 / 1499.20 | 41.60 | 425.60 | 0 / 0 | 0 |
| released-raw | zero-complex-24 | 15/15 | 125.80 / 298.60 | 3.20 | n/a | 0 / 0 | 0 |
| released-precompiled | zero-complex-24 | 15/15 | 111.90 / 266.80 | 3.00 | n/a | 0 / 0 | 0 |
| released-url | zero-complex-24 | 15/15 | 149.40 / 314.20 | 2.70 | n/a | 0 / 0 | 0 |
| better-raw | zero-complex-24 | 15/15 | 103.70 / 228.50 | 3.00 | n/a | 0 / 0 | 0 |
| better-narrow | sparse-complex-24 | 15/15 | 156.40 / 379.30 | 3.80 | n/a | 0 / 0 | 0 |
| better-precompiled | sparse-complex-24 | 15/15 | 132.00 / 254.60 | 3.30 | n/a | 0 / 0 | 0 |
| better-precompiled-current | sparse-complex-24 | 15/15 | 144.00 / 333.40 | 3.60 | n/a | 0 / 0 | 0 |
| better-precompiled-narrow | sparse-complex-24 | 15/15 | 150.20 / 396.50 | 3.50 | n/a | 0 / 0 | 0 |
| better-tree | sparse-complex-24 | 15/15 | 163.80 / 251.00 | 3.40 | n/a | 0 / 0 | 0 |
| better-static | sparse-complex-24 | 15/15 | 140.80 / 396.70 | 8.20 | 37.00 | 0 / 0 | 0 |
| better-static-content | sparse-complex-24 | 15/15 | 149.60 / 369.30 | 6.60 | 29.80 | 0 / 0 | 0 |
| svgr-raw | sparse-complex-24 | 13/15 | 159.60 / 347.70 | 94.30 | 77.70 | 2 / 0 | 0 |
| svgr-optimized | sparse-complex-24 | 15/15 | 173.70 / 371.10 | 119.90 | 86.50 | 0 / 0 | 0 |
| unplugin-icons | sparse-complex-24 | 15/15 | 127.50 / 204.40 | 106.80 | 82.70 | 0 / 0 | 0 |
| inline | sparse-complex-24 | 15/15 | 69.30 / 213.10 | 1.20 | 1.00 | 0 / 0 | 0 |
| better-url | sparse-complex-24 | 15/15 | 72.30 / 151.80 | 1.10 | n/a | 0 / 0 | 0 |
| react-svg | sparse-complex-24 | 15/15 | 91.20 / 184.30 | 1.30 | n/a | 0 / 0 | 0 |
| react-inlinesvg | sparse-complex-24 | 15/15 | 405.40 / 569.20 | 2.30 | 207.10 | 0 / 0 | 0 |
| released-raw | sparse-complex-24 | 15/15 | 108.40 / 134.50 | 1.60 | n/a | 0 / 0 | 0 |
| released-precompiled | sparse-complex-24 | 15/15 | 102.00 / 129.90 | 2.00 | n/a | 0 / 0 | 0 |
| released-url | sparse-complex-24 | 15/15 | 118.90 / 129.50 | 1.20 | n/a | 0 / 0 | 0 |
| better-raw | sparse-complex-24 | 15/15 | 64.30 / 77.20 | 1.80 | n/a | 0 / 0 | 0 |
| better-current | sparse-complex-24 | 15/15 | 64.50 / 110.80 | 1.50 | n/a | 0 / 0 | 0 |
| better-precompiled | dense-complex-24 | 15/15 | 550.90 / 606.10 | 1.40 | n/a | 0 / 0 | 0 |
| better-precompiled-current | dense-complex-24 | 15/15 | 550.30 / 714.90 | 1.60 | n/a | 0 / 0 | 0 |
| better-precompiled-narrow | dense-complex-24 | 15/15 | 533.80 / 799.70 | 1.40 | n/a | 0 / 0 | 0 |
| better-tree | dense-complex-24 | 15/15 | 556.40 / 786.40 | 1.30 | n/a | 0 / 0 | 0 |
| better-static | dense-complex-24 | 15/15 | 517.90 / 855.60 | 1.90 | 151.50 | 0 / 0 | 0 |
| better-static-content | dense-complex-24 | 15/15 | 533.20 / 819.90 | 2.00 | 155.30 | 0 / 0 | 0 |
| svgr-raw | dense-complex-24 | 15/15 | 415.80 / 518.20 | 200.80 | 227.40 | 0 / 0 | 0 |
| svgr-optimized | dense-complex-24 | 15/15 | 313.10 / 370.30 | 137.40 | 133.00 | 0 / 0 | 0 |
| unplugin-icons | dense-complex-24 | 15/15 | 411.80 / 517.10 | 211.30 | 220.70 | 0 / 0 | 0 |
| inline | dense-complex-24 | 15/15 | 281.00 / 389.50 | 1.00 | 0.90 | 0 / 0 | 0 |
| better-url | dense-complex-24 | 15/15 | 612.30 / 834.50 | 1.30 | n/a | 0 / 0 | 0 |
| react-svg | dense-complex-24 | 15/15 | 2216.70 / 5587.70 | 1.30 | n/a | 0 / 0 | 0 |
| react-inlinesvg | dense-complex-24 | 15/15 | 2322.30 / 2551.50 | 29.00 | 1093.80 | 0 / 0 | 0 |
| released-raw | dense-complex-24 | 15/15 | 661.30 / 790.50 | 1.30 | n/a | 0 / 0 | 0 |
| released-precompiled | dense-complex-24 | 15/15 | 605.60 / 728.90 | 1.40 | n/a | 0 / 0 | 0 |
| released-url | dense-complex-24 | 15/15 | 682.20 / 822.10 | 1.20 | n/a | 0 / 0 | 0 |
| better-raw | dense-complex-24 | 15/15 | 528.30 / 657.10 | 1.30 | n/a | 0 / 0 | 0 |
| better-current | dense-complex-24 | 15/15 | 556.20 / 671.80 | 1.30 | n/a | 0 / 0 | 0 |
| better-narrow | dense-complex-24 | 15/15 | 524.80 / 605.00 | 1.30 | n/a | 0 / 0 | 0 |

The first sample and every failed sample remain in the raw JSON. A fresh document is required per profile and scenario to label the first sample library-cache-cold. Fresh runtime URL tokens avoid prior HTTP-cache hits; warm samples retain each library's normal request caching. Two animation frames measure a paint opportunity, not physical presentation. Opacity updates apply to the SVG for static adapters and Better SVG, and to the documented wrapper for react-svg. Memory readings and long tasks are diagnostics, not leak evidence.
Resource loads count SVG Resource Timing entries, including cache hits and coalesced fetches. They are not necessarily separate network requests. Transferred-resource counts and transfer bytes remain in the raw data. Encoded body sizes can count a cached body more than once. The Resource Timing buffer is expanded to retain the repeated-icon workload. First-use resource counts are captured before the hydration probe, so hydration loads do not inflate them.
Hydration timings measure a client hydrateRoot call on HTML produced with browser-side renderToString in the same benchmark origin. They are React hydration mechanics with available browser modules, not proof of Node SSR eligibility or server-rendered hydration. Profiles that cannot render the expected server HTML are marked n/a and use a client root instead. Recoverable hydration errors are counted separately from render and update validity.

## Correctness observations

Capability fixtures are built separately from the timing assets. They record computed paints, roles, descriptions, reference resolution, duplicate IDs, and external CSS behavior. These are observations, not a common-feature assertion that every library promises sanitization, caller-reference rewriting, or descendant paint overrides. Review the contract results before treating any optimization as compatible.

## Coverage gaps

The corpus includes catalog icons and two small repository assets, not a representative set of editor exports. This run does not measure real mobile devices, React Native, Astro SSR, Node-rendered hydration, bandwidth-limited HTTP delivery, GPU presentation, or browser engines not listed in the raw browser metadata. Do not extrapolate desktop timings to those environments. The static pre-render profile is opt-in and its bundle-size and rendering tradeoffs are visible in the tables above.
