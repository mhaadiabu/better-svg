# Compiled ID reference locations

The retained optimisation caches candidate attribute and child locations by AST
node identity. Unaffected subtrees are skipped. Timing references now find the
longest matching ID by checking dot boundaries rather than sorting all IDs for
each timing term. All adapters using shared ID scoping receive the change.

Raw before/after files contain 100 samples following 30 warmups per operation.
The same stage script ran sequentially with original a4c3fb4 IDs and the optimised
IDs. The fixture and all other sources were unchanged. This is one process per
variant; repeat runs and browser confirmation remain necessary.

At 1,000 paths the median scope stage decreased from 0.110 ms to 0.00516 ms
(21.3x). Scope plus serialization decreased from 0.387 ms to 0.266 ms (1.45x).
SSR decreased from 0.593 ms to 0.497 ms (1.19x). At 100 paths SSR regressed from
0.0812 ms to 0.131 ms despite a faster scope stage. Small-input scope also
regressed in this run (0.0150 to 0.0285 ms). Parsing, which was unchanged, varied
substantially: these observations must not be presented as stable end-to-end
speedups. Output HTML byte counts matched at every size.

The plan is compiled lazily on first traversal and assumes immutable parsed ASTs,
as existing ID and serialized-child caches do. It conservatively retains every
attribute containing a hash and every CSS text node. CSS, ARIA, href and caller
attribute rewriting continue through the existing implementation.

This phase does not establish browser mount or hydration gains, bundle impact,
ID-heavy artwork gains, or a safe DOM-independent browser parser replacement.
No release or tag has been created.

## Specialised React children experiment

`static-codegen.mjs` emits hoisted React element expressions for a conservative
subset of zero-ID geometric artwork. `static-runtime.tsx` and
`artwork-runtime.tsx` are benchmark-only runtime prototypes, retaining the normal
presentation fallback when colour, labels or root IDs change the AST. The Vite
plugin default and published runtime are unchanged by this experiment.

`static-node.json` adds zero, sparse (two IDs) and dense (three IDs per group)
workloads, plus first-use plans. Parsed SSR trees matched between compiled and
markup variants for eligible cases; self-closing syntax differs. SSR was slower
with React elements across all eligible sizes in this run.

`static-browser.json` records 15 samples after five warmups in a Chromium preview
using the Vite development server. No recoverable hydration errors were reported.
At 100 instances of 100 paths, markup versus compiled-elements medians were:
mount 18.8 versus 49.7 ms, updates 5.8 versus 20.8 ms, hydration 25.7 versus
69.3 ms. A one-path/one-instance case favoured elements (mount 0.4 versus 0.3 ms).
These are synchronous commit timings, without paint. The tab was not shown on
screen; document.visibilityState reported visible. Variants ran in fixed order,
React development instrumentation was enabled, and timer resolution was 0.1 ms.
Production builds and rotating independent runs are needed before generalising.
The prototype is therefore retained only as an experiment, not enabled by default.

Run `node experiment-serve.mjs` from this directory, open
`http://127.0.0.1:4175/experiment`, then call `runExperiment()` in the browser.

## Pre-rendered content and browser parser/symbol probes

`compiled-content.json` measures the retained opt-in pre-rendered-markup approach,
which avoids decoding the packed tree until a presentation override needs it.
For 1,000 paths cold factory-plus-SSR medians were 0.547 ms normally and 0.00841 ms
with pre-rendered markup (65x); warm results were 0.00768 and 0.00719 ms. The
compressed fixture representation grew from 2,478 to 5,331 bytes. These are one
source-loaded Node process and compressed data, not application bundle sizes.
Exact SSR output matched normal rendering for plain, labelled, colour-overridden,
and caller-ID/style/ARIA cases. This is opt-in, because the payload tradeoff is
substantial. ID-containing artwork retains its existing path.

`parser-sprite-browser.json` contains further development-browser probes:

- Native DOMParser versus xmldom sanitised ASTs matched on the tested workload.
  At 100 paths medians were 0.6 versus 0.3 ms; at 1,000 they were 4.8 versus
  6.5 ms. No browser-parser replacement is retained. This small safe fixture is
  not a security corpus or proof of parser equivalence.
- For 100 copies of 100 paths, the shared-symbol prototype reduced mount from
  17.9 to 5.1 ms and hydration from 23.6 to 2.9 ms. Instance ARIA labels remain on
  outer SVGs; the shared definition is hidden. It deliberately only probes
  ID-free geometry. CSS targeting descendants, internal IDs, per-instance
  gradients/masks, SSR definition delivery and cross-browser behaviour have not
  been established, so it is not a published renderer.
- Pre-rendered content warm mount was 19.7 versus 17.9 ms for normal markup and
  hydration 25.5 versus 23.6 ms. It targets cold setup, not faster DOM construction.

The browser runs used fixed order and synchronous commits without paint. They
are exploratory comparisons; use the production experiment and repeated rotating
runs for stronger conclusions. Run `node experiment-production.mjs` to build and
serve the experiment at port 4176 without React development instrumentation.

The adaptive reference strategy now defers plan compilation to reuse and uses
normal traversal for dense IDs. Second-use cost is recorded separately, rather
than hidden in warmups. The initial after.json describes the first prototype;
consult rotated results for the final strategy.

## Final repeated comparisons

`rotated/` retains two independent process pairs, with order original/candidate
then candidate/original. Source revision and CPU are in each file. Final warm
1,000-path/two-ID scoping medians were 0.107/0.109 ms originally and
0.00636/0.00702 ms with reuse plans (15.5–16.9x). First-use medians were
0.161/0.156 versus 0.157/0.162 ms. The plan cost moves to second use and is recorded
in those files; it is not free. Artwork with more than 16 IDs uses direct traversal.
The 3,000-ID workload had mixed results: warm 2.38/2.63 versus 2.62/2.48 ms and
cold 4.28/4.76 versus 5.21/4.53 ms. The dense regression did not repeat consistently
across order. Small one-path scoping did not show a repeatable regression; zero-ID
warm values approach the timer/noise floor. This is two pairs, not a broad hardware
survey. `id-bundle.json` records a 363-byte gzip increase for the isolated entry
(2,428 to 2,791 bytes), including dependencies.

`production-browser-0.json` through `production-browser-3.json` repeat the rendering
probe in four fresh documents with rotating variant order and production React.
At 100 instances of 100 paths, markup mount medians were 17.9–28.4 ms versus
24.5–47.4 ms for React elements. Markup hydration was 1.3–2.0 ms versus
15.1–27.2 ms for React elements. The hoisted-element default remains rejected.
Pre-rendered-markup warm mount was 14.3–28.2 ms and hydration 0.9–2.1 ms; warm
benefit is not consistent. The shared-symbol probe mounted in 0.9–2.2 ms and
hydrated in 0.4–0.8 ms, but still lacks the compatibility proof described above.
All runs reported zero recoverable hydration errors. These are synchronous commit
timings, with no paint or layout measurements, in an off-screen browser tab.
Timer resolution is 0.1 ms; tiny cases should not be ranked. Fresh documents do
not reset the browser process, network cache or operating-system cache.
