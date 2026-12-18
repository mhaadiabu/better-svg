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
