# Integrate with webpack and Turbopack in Next.js

Add [a Next.js config wrapper](../../packages/svg/README.md#nextjs-app-router)
for the App Router. Next.js 16 uses Turbopack by default and still supports
webpack. Both bundlers can call the same SVG loaders. The loaders share source
scanning, catalog resolution, type generation, optimization, and compilation
with the Vite plugin. Each integration uses its own bundler for module
transforms, file invalidation, and deferred chunks.

Apply the name registry transform to the browser graph, where the React adapter
resolves names after hydration. Catalog packages and filesystem access stay
in Node.js during the build. Named rendering uses the same URL fallback as
the React adapter.

A static SVG import compiles to a React component and can render inline during
server prerendering. The importing module declares the App Router client
boundary. The SVG query selects the component transform and leaves ordinary
SVG imports to Next.js.

- [Decision issue #50](https://github.com/mhaadiabu/better-svg/issues/50)
- [Next.js server and client modules](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Next.js Turbopack loaders](https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopack)

## Integration verification

Verified against Next.js 16.4.6 and React 19.3.1 after integrating the current
dev branch. A standalone consumer extracted the npm tarball and reused installed
workspace dependencies through symlinks. Both webpack and Turbopack production
builds prerendered a Client Component importing a sanitised static SVG from a
Server Component. The fixture used a custom distDir; Turbopack required a root
containing the symlink targets. This does not establish a clean-registry install.

Existing package tests, workspace type checks, lint, package and documentation
builds, packed Node entry checks, source maps, and catalog declaration checks
passed. A config factory check confirmed existing settings and callbacks survive.

Browser hydration, development refresh, lazy chunk fetching, and the full
catalog/error/config-format matrix still need independent runtime verification.
These checks must not be inferred from successful production compilation.

The Vite plugin, extractor, precompiler, and optimizer remain at the dev baseline.
Their paths remain available to benchmarks and performance PRs #89, #87, and #88.
The latter stack adds static artifact compilation beyond this baseline; reconcile
Next's static helper with that API when integrating the stack. Both changes use
a 0.6.0 changelog heading, which needs reconciliation before release.
