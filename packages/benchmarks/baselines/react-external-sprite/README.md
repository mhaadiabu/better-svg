# React external-sprite probe

Independent branch from dev; does not include PR #87. Both PRs reserve the
unreleased 0.6.0 version; their changelogs and createStaticSvg implementation
must be reconciled before either stack is integrated. This branch does not depend
on the pre-rendered-content implementation in #87.

Run `node packages/benchmarks/sprite.mjs` after building the SVG package. It builds
actual Vite static imports with sprite mode enabled and a normal packed baseline,
then serves production React at port 4180. `run()` in the page measures 24 copies
of a 100-path workload: five warmups and fifteen synchronous mount samples.
An initial Chromium off-screen run recorded medians of 6.6 ms inline and 2.6 ms
sprite. Per-instance labels and refs were checked, SSR HTML was hydrated with no
recoverable errors. These are preliminary fixed-order commit timings, not paint
measurements or a broad speed claim. Cold external content was initially unloaded
(getBBox zero); a later independent mount resolved to width 100 and height 10,
confirming browser resolution of the real same-origin external symbol asset.
This load delay is material. A visible paint comparison is still outstanding.

The emitted sheet was 2.36 KB raw, 0.33 KB gzip. The benchmark's JS includes both
renderers, React's browser SSR generator and workload data; its total is not a
consumer package size. Sprite mode keeps the packed fallback, increasing delivery
bytes. Document descendant CSS and mutation cannot cross the use boundary.
IDs, CSS classes/styles, labels embedded in source, references and non-geometric
artwork fall back inline. Explicit colour overrides also fall back. Absolute
asset bases disable sprites conservatively. No global registry/host is created.

Further coverage needed before broadening eligibility: visible paint, multiple
browser engines, independent rotating runs, dynamic colour and callback probes,
and the remaining runtime/cache/adapter performance initiative. The current
implementation intentionally does not support gradients or masks in sprites.

## Follow-up: server parity and delivery

`node packages/benchmarks/sprite-ssr.mjs` now builds real Vite server and client
bundles for `/`, `/nested/` and `./`. It imports the server bundle in Node and
renders actual server HTML. Root/nested URLs match client asset references.
Relative bases exposed a mismatch because Vite normalises the server base; both
sides now fall back inline. The main probe writes ssr.html using real server HTML.
`hydrateReal()` checks its hydration and callback/ref path. The follow-up reported
zero recoverable errors and one load callback; `fallbackProbe()` verified
sprite → explicit fill inline → sprite, preserving the single callback with
original markup. These checks use actual compiled imports, not a browser SSR
approximation. Absolute external bases remain conservatively inline.

`delivery.json` records four production rounds rotating inline/cold/warm delivery.
Cold queries use unique URLs; warm queries reuse the same URL after prewarming.
All twelve probes reached 100×10 geometry. Cold geometry readiness was 7.4–12.5 ms,
warm 1.1–3.2 ms, inline 0.5–7.4 ms. rAF was available in eleven probes; one timed
out after 250 ms, so no stable paint timing can be claimed. `rendered.png` captures
the actual external symbol painted as a black 100×10 strip. Geometry readiness
and the next frame opportunity are not precise first-pixel timestamps. Runs share
one browser document/process; cold query busting does not reset DNS or OS caches.
No network throttling was applied. The cold asset fetch can outweigh DOM savings.

Use `runDelivery(mode, key, assetURL)` in the served page to reproduce: `inline`
ignores assetURL; `sprite` fetches it with the supplied query key. The current
fixture's asset URL is reported by the real build and run(). The helper polls
geometry with a five-second bound and records frame availability separately.

Local lint, types, all 330 existing tests (one skipped) and package builds passed
after the relative-base correction. No new unit tests. #89 separately implements
bounded data-URL decode reuse and shallow immutable Vue state; no code from it
or #87 is included here. Their pending 0.6.0 changelogs and #87's createStaticSvg
signature still require explicit integration reconciliation.
