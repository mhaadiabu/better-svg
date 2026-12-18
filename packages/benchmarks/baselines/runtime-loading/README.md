# Runtime loading and adapter probe

Run `node runtime.mjs` from packages/benchmarks. Source-loaded Node/Vue microbench,
20 warmups and 100 synchronous traversal samples, plus 500 sequential data-URL
resolutions. This is not a browser frame benchmark or a cross-hardware claim.

Before: 1,000-path Vue deep-ref traversal median 3.35 ms versus 0.394 ms shallow.
The Vue adapter owns immutable state snapshots and only replaces state.value;
shallowRef avoids proxying every nested AST node without exposing mutable state.
The corresponding one-path probe was 0.0147 versus 0.00271 ms.

The resolver decoded a repeated data URL 500 times with cache enabled. Reusing
markup in the existing bounded cache reduces that to one. Large fixture total
resolution time was 70.9 ms before and 38.3 ms after in independent single runs;
tiny fixture total was effectively unchanged at 3.09 versus 3.08 ms. Cache-key
construction and promise/controller overhead remain, so no claim of eliminating
all resolution cost follows. clearSvgCache and the existing 500-entry cache bound
apply; cache:false bypasses reuse. Sanitised parsed caches remain separate.

Real loopback HTTP, 10 concurrent callers, 10 ms synthetic server delay: public
responses used one request (73.3 ms cold group) and zero warm requests (0.067 ms).
Private responses used ten requests and another warm request (50.5/13.1 ms).
Cancelling one shared consumer left another consumer successful. Network cache,
request joining, custom-fetch options and cancellation code are unchanged.
Existing resolver and cache tests passed, including relevant isolation cases.

Catalogue pruning was already measured in the independent #87 work. No catalogue
or transport rewrite is included here: current profiles do not justify changing
privacy-aware sharing or delivery semantics. Solid already uses shallow signals;
Angular already uses shallow signals; no Angular state representation change is justified by the proxy measurements.
No alternate parser or generic element renderer is introduced. The private
controller request effects in Vue/Solid/Svelte already exclude presentation-only
props; changing callback or root styling should not cause a network reload.

This branch starts from dev and contains neither #87 nor #88. All reserve the
same pending 0.6.0 release; changelog sections need integration before merging.
Checks: workspace lint; SVG types, existing tests (330 passed, one skipped), and
JS/Svelte/Angular/Astro builds passed. No unit tests were added.


## Svelte and cache follow-up

The same probe now imports Svelte's actual client proxy machinery (benchmark
only, no internal Svelte API is used by the package). At 1,000 paths traversal
was 6.51 ms through the deep proxy and 0.514 ms for the raw tree. The one-path
case was 0.00989 versus 0.00116 ms. Svelte component state is replaced as whole
snapshots by the controller, so `$state.raw` removes this unnecessary proxying.
These remain traversal microbenchmarks, not claims about mount or frame speed.

`node packages/benchmarks/adapters.mjs` builds production Vue and Svelte components
and serves a browser probe at port 4181. `runAdapters()` mounted both adapters,
updated title, fill and width, verified DOM output, checked one load callback
through presentation-only updates, then verified cleanup. Both passed. A separate
ephemeral Vue DOM probe also checked caller class updates. No unit-test files
were added. Raw timing/cache results are retained in `final.json`.

The data-cache probe verifies hit reuse, cache:false bypass, clearSvgCache, and
500-entry eviction: the expected decoder count was 506 after two cached calls,
two bypass calls, clearing, filling 501 distinct entries, and revisiting the
original. All checks passed. Real loopback public/private request and independent
consumer cancellation checks are repeated in the same run.

Solid and Angular already use shallow signals, and their request effects read
only source/loading options, separately from presentation effects. No equivalent
deep-proxy change is warranted. Angular still removes/reapplies root attributes
on presentation effect cleanup; without a browser profile showing that root-only
work is material, this PR does not change those mutation semantics. Catalogue
pruning and deferred-delivery paths remain as measured by #87, with no new
transport/privacy policy or DOM-independent parser introduced here.

## Shared React/Astro synchronous data resolution

React's immediate path and Astro's validation path now share `resolveDataSvg`
with resolveMarkup. The helper stores raw decoded markup in the existing bounded
markup cache using the data URL itself as key. Network entries keep their existing
JSON tuple keys, redirect distinctions and public/private policies. Valid data
keys start with data:, whereas network tuple keys start with [, so the key
namespaces cannot collide. There is still only one shared 500-entry budget.

An ephemeral real-adapter probe mounted React and called loadAstroSvg, checking
both percent-encoded and base64 data. For each adapter and encoding, three loads
decoded once with cache enabled and three times with cache:false. React SSR
performed zero decodes, preserving its loading-only server output. Callback counts
were three per three loads; Astro's callback remained asynchronous. Unsafe SVG
children were removed. Empty and malformed SVG data URLs, non-SVG data URLs and
disallowed Astro origins retained rejection. The temporary scripts were removed;
no unit-test files were introduced. These are ordinary React mounts, not Strict
Mode development double-render counts.

`data-lookup.json` isolates actual cache getter calls with four alternating-order
pairs of 500 hits. At 1,000 paths JSON-key hits took 5.43–12.76 ms per group versus
0.0140–0.0143 ms with raw data keys. This is a cache-key microbenchmark, not an
adapter or frame speedup. `shared-data.json` repeats the runtime/data/cache/network
probe using the shared helper. Host and process noise still apply to comparisons
with earlier independent runs. Existing hit/bypass/clear/eviction assertions and
public/private HTTP/cancellation checks continue to pass.

Malformed React data URLs retain their existing asynchronous fetch/error fallback
and are not negative-cached; the optimisation targets valid SVG data. Large unique
data URLs still cost one decode and one parse, and the existing cache bound counts
entries rather than bytes. No HTTP policy, redirect validation or sanitisation
bypass is introduced. Source and scoped-ID rendering logic remains unchanged.
