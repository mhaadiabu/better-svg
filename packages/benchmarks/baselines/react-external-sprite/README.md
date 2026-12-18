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
