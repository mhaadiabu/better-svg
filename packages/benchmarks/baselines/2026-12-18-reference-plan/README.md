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
