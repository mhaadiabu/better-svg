# @mhaadi/svg

Inline SVG rendering for React, React Native, Vue, Svelte, Solid, Astro, and Angular.

Load SVG markup, data URLs, or remote URLs. Render local assets and registered catalog icons by name. Sanitization and per-instance ID scoping are enabled by default.

[Documentation](https://svg.mhaadi.dev/docs) · [Source](https://github.com/mhaadiabu/better-svg) · [Changelog](https://github.com/mhaadiabu/better-svg/blob/main/packages/svg/CHANGELOG.md)

## Install

```bash
pnpm add @mhaadi/svg
```

## Usage

```tsx
import { SVG } from "@mhaadi/svg/react";

export function Logo() {
  return <SVG src="/logo.svg" size={32} title="Acme" />;
}
```

Use `name="brand/logo"` for registered assets. The [Vite plugin and Astro integration](https://svg.mhaadi.dev/docs#local-discovery) discover local SVGs, with optional SVGO optimization and build-time precompilation. The plugin also registers literal catalog names and generates TypeScript suggestions. React projects can import compiled SVG components with `?better-svg`. The [icon catalog](https://svg.mhaadi.dev/docs#icon-catalog) resolves installed icon packages and can bundle icons for offline use.

### Next.js App Router

Use `withSvg` with Next.js 16.4.6 or newer. It configures the native
Turbopack and webpack builds.

```js
// next.config.mjs
import { withSvg } from "@mhaadi/svg/next";

export default withSvg({}, { precompiled: "tree" });
```

Place `logo.svg` in `src/assets/svg/` or `app/assets/svg/`. To use catalog
names such as `lucide:house`, install the collection, for example
`@iconify-json/lucide`.

```tsx
// app/page.tsx
import { SVG } from "@mhaadi/svg/next/client";

export default function Page() {
  return <SVG name="logo" width={24} height={24} />;
}
```

The client entry can be rendered from a Server Component. Named icons render
after hydration. To inline artwork in the initial HTML, import a file with
`?better-svg` inside a module marked `"use client"` and render that component
from the server. Add `import "@mhaadi/svg/next/static";` to an included
`.d.ts` file for TypeScript. Normal `.svg` imports keep Next.js image handling.

The wrapper refreshes the registry when local SVGs or scanned catalog
references change. Production builds send locally used icons up front and
load the remaining local icons on demand. Dynamic JSX names the scanner can
detect cause it to keep the full local registry up front. Set `pruneLocal:
false` to opt out of pruning. Catalog auto-registration scans literal names,
and the wrapper generates declarations for installed collections. It writes
`src/svg-catalog.d.ts` when `src` exists, or `svg-catalog.d.ts` at the project
root. Use `catalog.types` to choose a different location or turn off generation.
Use `catalog` to change the scan scope, configure strict mode, or disable scanning.

Set `dirs` to change the local folders. `precompiled: true` keeps the
original registered XML for load callbacks, and `"tree"` ships a packed tree
with reserialized XML. Install `svgo` to use `svgo: true` or declarative
options. For SVGO callbacks or custom plugins, set `svgoConfig` to a
project-relative Node module that default-exports the same SVGO option
accepted by `svgPlugin`.

[Next.js setup examples](https://svg.mhaadi.dev/docs?fw=react#nextjs)

## React Native
## Framework imports

| Framework    | Import path                |
| ------------ | -------------------------- |
| React 18+    | `@mhaadi/svg/react`        |
| React Native | `@mhaadi/svg/react-native` |
| Vue 3        | `@mhaadi/svg/vue`          |
| Svelte 5     | `@mhaadi/svg/svelte`       |
| Solid 1.9+   | `@mhaadi/svg/solid`        |
| Astro 5+     | `@mhaadi/svg/astro`        |
| Angular 20+  | `@mhaadi/svg/angular`      |

Astro uses a default import. The other adapters export `{ SVG }`. Angular uses `<better-svg>`. React Native requires `react-native-svg`. Install only the framework peers you use.

See the [docs](https://svg.mhaadi.dev/docs) for loading and fallback states, accessibility, color overrides, caching, and security options.

## License

MIT. See [`LICENSE`](./LICENSE).

## Automatic local discovery

Add the Vite plugin to discover files in `src/assets/svg` and `app/assets/svg`.
Then `<SVG name="logo" />` renders `logo.svg` without fetching it. A nested
file such as `social/github.svg` uses `name="social/github"`.

```ts
// vite.config.ts
import { defineConfig } from "vite";
import svgPlugin from "@mhaadi/svg/vite/plugin";

export default defineConfig({
  plugins: [svgPlugin({ dirs: ["src/icons", "src/illustrations"] })],
});
```

Astro users can add the integration instead.

```ts
// astro.config.mjs
import { defineConfig } from "astro/config";
import svg from "@mhaadi/svg/astro/integration";

export default defineConfig({ integrations: [svg()] });
```

`dirs` replaces the default directories. Paths are relative to the project
root, slash-separated for nested names, and must contain no globs or `..`
components; anything else fails plugin setup with `SVG directories must be
paths relative to the project root without globs or '..'.` The first
directory wins when names overlap. Names are normalized at registration:
leading slashes and a trailing `.svg` suffix are trimmed, so
`/icons/logo.svg` and `icons/logo` resolve to the same entry. Symlinked files
are followed, symlink loops are skipped, and explicit calls to
`registerLocalSvgs` from `@mhaadi/svg/local` override discovered entries. A
missing name still falls back to `/assets/svg/{name}.svg`.

Discovery includes every SVG in the configured directories in the bundle.
Keep those directories limited to assets the app uses. Development reloads
the page when an SVG is added, edited, or removed. No optimization runs
unless you enable the optional SVGO pass below. The existing
`import "@mhaadi/svg/vite"` registration remains available for default
directories, but the config plugin handles custom paths and Astro SSR.

The same plugin auto-registers icon-package names that appear in your
source: the scan is on by default, `catalog: false` turns it off, and
`catalog: { ... }` scopes it. Scan behavior, warnings, and options live
under [Icon catalog](#icon-catalog).

## Optional SVGO pass

The local-discovery plugins (`@mhaadi/svg/vite/plugin` and
`@mhaadi/svg/astro/integration`) accept an `svgo` option that runs SVGO over
every discovered file before registration. The pass is off by default and
nothing is plumbed through unless you opt in. Remote, `?raw`, or manually
registered SVGs are never touched; catalog icons found by the `catalog`
scan go through the same pipeline because the plugin produces their markup
the same way.

Install svgo first; it is an optional peer dependency:

```bash
pnpm add -D svgo
```

`svgo: true` runs a preset-safe list of `#default` plugins whose settings we
control: `preset-default` with `cleanupIds`, `removeDesc`, `minifyStyles`,
and `removeDeprecatedAttrs` disabled. Those off plugins are the ones most
likely to break a rendering pipeline that rewrites IDs and
accessibility references; icons referencing gradients, masks, or clip paths
keep working. The `preset` and `plugins` options are incompatible;
combining them in the same settings object fails the build.

```ts
svgPlugin({ dirs: ["src/icons"], svgo: true });
```

You can switch the pass per file (per-collection: match name prefixes) with
a `filter` predicate that receives the discovered name, opt out per name,
and pass any SVGO option (`multipass`, `floatPrecision`, `js2svg`) next to
it. Names are relative to each configured directory, so a file
`src/icons/social/github.svg` in `dirs: ["src/icons"]` passes the name
`social/github`:

```ts
svgPlugin({
  dirs: ["src/icons", "src/illustrations"],
  svgo: {
    filter: (name) => name.startsWith("social/"),
    multipass: true,
    floatPrecision: 3,
  },
});
```

For direct control, pass a `plugins` list. It is a full SVGO plugin
configuration: names are validated against the installed svgo's built-in
plugins, unknown names fail the build, and the SVGO settings you choose are
sent to svgo as given.

```ts
svgPlugin({
  dirs: ["src/icons"],
  svgo: { plugins: ["preset-default", { name: "cleanupIds" }, "removeViewBox"] },
});
```

`svgo` also accepts a function `(name) => options | false` when different
files need different settings.

### Build errors

The plugin fails the build with the offending file name in the message:

| Trigger                                             | Message                                                                                                                                                        |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `svgo` option enabled without svgo installed        | `` `The SVGO pass is enabled, but "svgo" is not installed. Add svgo to your development dependencies (for example `pnpm add -D svgo`) and rerun the build.` `` |
| A custom/pass-through SVGO config errored on a file | `SVGO pass failed for "<name>": <message>`                                                                                                                     |
| `preset` set together with `plugins`                | `The "preset" option and the "plugins" list are incompatible; pass one or the other.`                                                                          |
| Unknown plugin name in a `plugins` list             | `Unknown SVGO plugin "<name>". Known built-in plugins: <sorted list>.`                                                                                         |
| SVGO produced empty output for a non-empty file     | `svgo produced no markup, the SVG is likely malformed.`                                                                                                        |
| Absolute path, glob, or `..` in `dirs`              | `SVG directories must be paths relative to the project root without globs or '..'.`                                                                            |
| Markup that is not an SVG reached `precompiled`     | `Precompile pass failed for "<name>": markup is not a valid SVG document.`                                                                                     |

At runtime, `registerLocalSvgs` validates a `precompiled` tree and throws on
malformed input (`Precompiled SVG "<name>" is malformed: expected a parsed svg
tree.` or, if the tree fails sanitization, `Precompiled SVG "<name>" is not a
valid sanitized svg tree.`), and rejects a precompiled key with no matching
markup entry (`Precompiled SVG "<name>" has no registered markup entry.`),
and refuses non-inline markup (`Precompiled SVG "<name>" expects inline svg
markup.`).

### What breaks and who fixes it

SVGO rewrites markup that the renderer and your app might depend on:

- `preset-default` and `cleanupIds` can remove or rename `id` attributes.
  External CSS, `url(#...)` references from other documents, and the
  `uniqueIds={false}` workflow then render without their references.
- Style-, shape-, and group-related plugins change elements and attributes
  that descendant CSS selectors and `fill`/`stroke` overrides match against.
- Path and number rounding changes sub-pixel rendering.

These are accepted risks in an opt-in pass, not bugs: audit optimized
markup instead of relying on visual regression. Keep the discovered SVGs in
version control, run the same `svgo` version locally and in CI, and diff
the registered output (or key attributes such as `id`, `url(#...)`,
`viewBox`) between configs in a snapshot test. When output changes, update
snapshots deliberately after reviewing the diff. Run an icon-by-icon visual
check when you choose the config, once; the CI markup audit is what keeps
later upgrades honest.

## Icon catalog

`@mhaadi/svg/catalog` resolves `collection:icon` names from icon packages
already installed in your `node_modules`. No network access, no per-icon
imports. Register the names you use up front, then pass them to `name` like any
local SVG:

```astro
---
import SVG from "@mhaadi/svg/astro";
import { registerCatalogIcons } from "@mhaadi/svg/catalog";

registerCatalogIcons(["lucide:house", "tabler:settings", "phosphor:bell", "hugeicons:home-01"]);
---

<SVG name="lucide:house" width={24} height={24} />
```

For each name, resolution checks installed packages in this order: the official
`@hugeicons/core-free-icons` package for hugeicons (kebab-case names are accepted,
`arrow-left-01` for its `ArrowLeft01Icon` module), the `@iconify-json/<collection>`
data package (works for every Iconify collection), the full `@iconify/json`
package, then plain SVG files shipped by the icon packages themselves:
`lucide-static` for lucide, `@tabler/icons` (outline first, then filled) for
tabler, and the regular weight of `@phosphor-icons/core` for phosphor.

Catalog resolution runs in Node.js and reads `node_modules`. For browser
lookup by name, use [the Vite plugin](#automatic-local-discovery),
[the Next.js integration](#nextjs-app-router), or
[an offline icon bundle](#offline-icon-bundles). Local files discovered by the
integration keep precedence over catalog icons. An unregistered catalog name
falls back to the `/assets/svg/{name}.svg` URL like any missing local name.

A name that resolves to no installed source is skipped, not rejected: a
misspelled icon or collection does not throw at registration. The name then
falls back to the `/assets/svg/{collection:icon}.svg` URL, the request 404s,
and the adapter's `fallback` state renders. To catch typos, compare the
return value, the list of names that actually registered, against the list
you passed in.

Names also accept a single trailing wildcard. `registerCatalogIcons(["lucide:*"])`
registers every name the installed lucide source can serve, and
`["lucide:arrow*"]` matches a name prefix; `bundleCatalogIcons` expands the
same list form, so an offline bundle can cover a whole collection. Expansion
logs the icon count and approximate markup size once it exceeds 250 icons or
256 KB, and an explicit name in the same list still fails `bundleCatalogIcons`
when it cannot resolve.

### Automatic registration

`svgPlugin` is the Vite plugin's default and named export. The earlier
`localSvgs` export and `LocalSvgOptions` type remain compatibility aliases
for `svgPlugin` and `SvgPluginOptions`. Astro's `svg()` integration uses the
same plugin and options.

Vite-plugin projects skip the array entirely. The source scan is on by
default: `svgPlugin()` with no options registers what your code actually
references, resolved from the same installed packages:

```ts
// vite.config.ts or astro.config.mjs
svgPlugin(); // scan on; svgPlugin({ catalog: false }) disables it
```

The scan reads source files under the project root, skipping `node_modules`,
build output, declarations, tests, and stories. It supports
`ts, tsx, js, jsx, mjs, astro, vue, svelte, html, mdx` and reads complete
`collection:icon` string literals in code and component or SVG `name` attributes. It skips
comments, markup prose, Markdown code examples, class names, native form and metadata names, and embedded
example strings. It is a source heuristic, not dependency-graph tree shaking.
Constants and arrays can register icons even if their modules are unused. When
the scan finds nothing, no registration is appended and the build output is
byte-identical. What it does with what it finds:

- Scanned registration is appended after the `dirs` registration with
  `override: false`, so local files and your own `registerLocalSvgs` calls
  keep precedence. React Native and other offline runtimes stay on
  `bundleCatalogIcons`; nothing about the fallback chain changes.
- A name whose collection is installed but that resolves to nothing logs a
  warning naming the files involved (a typo, or a hidden icon).
  `catalog: { strict: true }` escalates that case to a build error under the
  same `No source found for these catalog icons` message the bundler uses.
- A `name` attribute referencing a collection with no installed package logs the install hint,
  e.g. `Add @iconify-json/lucide (or lucide-static) and rerun.` Other unknown
  strings stay quiet, so event topics and module names do not suggest packages.
- Dynamic names built from template literals (`` `lucide:${id}` ``) cannot
  resolve by scanning; they log a hint pointing at `registerCatalogIcons`
  and keep rendering through the `/assets/svg/{name}.svg` fallback.
- Warnings are advisory by default; only `strict` fails the build, and it
  fails only on names whose collection is installed.
- Narrow the scan with `catalog: { include: ["src"] }`, add ignored paths
  with `exclude`, lower `maxFileBytes` (default 512 KB), or pass
  `searchPaths` when icon packages live outside the project. The `svgo` and
  `precompiled` plugin options apply to scanned icons exactly as they do to
  discovered files.

In dev the scan result is cached per plugin instance and re-scanned on
file changes: when a scanned file changes, the plugin re-runs the scan and
reloads the page if the registered set changed. When no names resolve, no
catalog registration is appended.

### Name types

Name types are on by default. When Vite resolves its configuration,
`svgPlugin()` discovers installed icon collections and writes
`src/svg-catalog.d.ts` if the Vite root has a `src` directory. Otherwise it
writes `svg-catalog.d.ts` at the Vite root. The generated file augments
`SvgName`, so typing `name="lucide:` suggests real names before you have
written your first icon.

```ts
svgPlugin();
svgPlugin({ catalog: { collections: ["lucide", "tabler"] } });
svgPlugin({ catalog: { types: "types/svg-catalog.d.ts" } });
svgPlugin({ catalog: { types: false } });
```

By default the unions cover every installed collection the resolver supports,
including Iconify data packages and the supported SVG and Hugeicons sources.
`catalog.collections` narrows suggestions only, not source registration.
Use it when a package such as `@iconify/json` contains more collections than
you want in the editor. `collections: []` clears the suggestions.

In dev, package manifest and lockfile changes refresh collection discovery,
cached source data, and the generated file. Restart Vite if you replace a
source package manually without changing a manifest or lockfile. Identical
content does not rewrite the file. Removing the last installed or selected
collection clears old generated declarations. No file is created if there
have never been any suggestions. The generator refuses to overwrite a file
without its generated-file header.

These are suggestions, not validation. Any string still compiles, including
dynamic names, unknown collections, and `/assets/svg/{name}.svg` fallbacks.

The standard Vite React TypeScript starter already includes `src` in
`tsconfig.app.json`. If your app uses a different source layout, set
`catalog.types` to a path relative to the Vite root that your app's
TypeScript config includes. Add the generated file to `.gitignore`. If an
older Vite plugin generated a root-level copy and your project now uses
`src/svg-catalog.d.ts`, remove the old copy to avoid stale suggestions.

Start Vite once to create the file. Framework template completion depends on
its language tools. The published adapter prop types share the generated
union. React JSX completion is checked with TypeScript's language service.
`bundleCatalogIcons` writes the types file in script mode
by default when `out` is set, `types: false` turns it off, and in-memory calls without `out` never
write unless `types` says so. Its unions are scoped to exactly the bundled
names, since an offline bundle's set is fixed.

## Offline icon bundles

`bundleCatalogIcons` (also from `@mhaadi/svg/catalog`) writes the resolved icon
sources into a plain data module your app imports, instead of registering them
on a machine that can read `node_modules`. Use it when the renderer runs where
neither the filesystem nor `fetch` is a fit: React Native, or a browser bundle
without the Vite plugin:

```ts
// scripts/generate-icons.ts, run once or in a dev loop
import { bundleCatalogIcons } from "@mhaadi/svg/catalog";

bundleCatalogIcons({
  names: ["lucide:house", "tabler:settings"],
  out: "./src/icons/generated.ts",
});
```

The output is a single map of name to inline SVG source:

```ts
// src/icons/generated.ts (generated)
export const bundledIcons: Record<string, string> = {
  "lucide:house": "<svg ...>",
  "tabler:settings": "<svg ...>",
};
```

`out` accepts `.ts`, `.mts`, `.js`, or `.mjs`; the extension picks the
generated format, TypeScript is the default without an `out` path, and pass
`format` explicitly when `out` ends in anything else. Two things fail loudly
instead of silently:

```text
No source found for these catalog icons: lucide:mistyped-name
Unsupported bundle output extension: ./icons/data.txt. Use .ts, .mts, .js, or .mjs, or set format.
```

Register the map with the local registry your adapter already resolves `name`
through, then use the icons like any local SVG:

```tsx
// React Native
import { SVG } from "@mhaadi/svg/react-native";
import { registerLocalSvgs } from "@mhaadi/svg/local";
import { bundledIcons } from "./icons/generated";

registerLocalSvgs(bundledIcons, { override: false });

const Home = () => <SVG name="lucide:house" size={24} />;
```

Generated sources render inline without fetching, so no name ever falls back to
the `/assets/svg/...` URL and no request is made at runtime. Emitting fails if
any requested name has no installed source, so a stale icon name is a build
error, not a runtime gap.

## Build-time precompilation

The local-discovery plugins also accept a `precompiled` option that turns the
pass into a build-time mode: the plugin parses and sanitizes every discovered
file during the build (consuming the SVGO-optimized markup when the pass is
on) and registers the resulting tree, so mounting `<SVG name="...">` skips XML
parsing and the sanitize pass and only does per-instance work such as id
scoping and color overrides. The runtime registration mode stays the default,
and dynamic sources keep the full runtime path.

```ts
svgPlugin({ dirs: ["src/icons"], svgo: true, precompiled: true });
```

The trade, in one sentence: build-time mode ships the parsed tree next to the
registered markup so icons pay their parse once at build instead of once at
run, at the cost of a larger bundle for every discovered icon. Precompiled
trees are generated by the plugin's own build pass, never by hand; do not
feed it markup you did not produce with this pipeline. Registration validates
and re-sanitizes the tree and rejects malformed input with a build error.

Without the plugin, `registerLocalSvgs` accepts the same shape as an escape
hatch for assets known at build time:

```ts
import { registerLocalSvgs } from "@mhaadi/svg/local";

registerLocalSvgs(
  { "brand/logo": "<svg ...</svg>" },
  {
    override: false,
    precompiled: { "brand/logo": { node: tree } },
  },
);
```

Precompiled registration fills the parsed cache synchronously. Browser and
Astro renders can reuse the sanitized tree without loading a parser to seed
the cache. An evicted entry can still be parsed from its markup.

Use `precompiled: "tree"` to ship just the parsed tree for discovered files
and scanned catalog icons. The first lookup decodes the tree and serializes
it as XML. The default renderer sanitizes the tree on demand, and cached
renders reuse it without parsing XML. `sanitize={false}` still renders the
unsanitized tree and is only for trusted SVG files.

```ts
svgPlugin({ dirs: ["src/icons"], precompiled: "tree" });
```

In tree mode, `onSvgLoad` receives serialized XML. Use `precompiled: true` if
you need the original registered markup in the callback.

## Keep unused local icons out of the initial bundle

By default, the plugin scans your project source during browser production builds. It
includes the names it finds in the initial registry and puts the remaining
files in a separate chunk. If a Vite plugin or dependency supplies a name the
scan missed, the first lookup loads that chunk before the icon renders.
The chunk contains only files from the configured discovery directories.
Names with no registry entry still resolve to `/assets/svg/{name}.svg`.

When the scanner detects a runtime name, such as `<SVG name={selectedIcon} />`
or a props spread, it includes the full registry up front. Server and
development builds also keep the full registry available immediately. Set
`pruneLocal: false` to include every discovered file up front in browser builds.

## Import a static React icon

With `svgPlugin()` enabled, add `?better-svg` to a React import. The plugin
parses and sanitizes the file at build time. The component renders on the
server and can hydrate on the client. It needs no SVG parser or URL loader
and a production build can drop unused imports.

```tsx
import Logo from "./icons/logo.svg?better-svg";

<Logo size={24} title="Acme" />;
```

TypeScript projects can add the following to their `vite-env.d.ts`:

```ts
/// <reference types="@mhaadi/svg/vite/static" />
```

The component supports refs, styling, paint overrides, accessible labels,
and ID scoping. `onSvgLoad` runs after the client commits and receives the
sanitized SVG serialized as XML. Invalid SVG files fail the build. Static
imports always sanitize the SVG. In development this feature requires a Vite
version that exposes its filesystem authorization check. Function-form
`svgo` options receive the file's project-relative path without `.svg`.

## Size and accessible text

```tsx
<SVG name="logo" size={24} title="Acme" desc="Acme company logo" />
<SVG name="wide-logo" size="2rem" width="6rem" title="Acme" />
```

`size` sets width and height. An explicit dimension takes precedence over
`size`, and an omitted dimension keeps the SVG's authored value.

On the web, `title` and `desc` replace the corresponding direct SVG children.
Omitting either prop preserves its authored element. Strings are escaped as
text. Generated references connect those elements to `aria-labelledby` and
`aria-describedby`. A nonempty title defaults to `role="img"`. Explicit
accessibility attributes override these defaults. Use `aria-hidden="true"`
for decorative icons, or `ariaHidden` in Vue and Angular. Changing labels
or dimensions does not fetch or parse the SVG again.

React Native maps `title` to `accessibilityLabel` and `desc` to
`accessibilityHint` on the wrapper View. An explicit accessibility label,
hint, or `accessible` prop takes precedence. A nonempty title makes the
wrapper accessible by default.

## Parsing

Browser adapters use the browser's XML parser. Astro and React Native use
`@xmldom/xmldom` to parse SVGs without a browser DOM. The package has this
runtime dependency; other adapters do not import it. Our sanitizer checks
the parsed tree before rendering.

Parsed and sanitized trees are cached by source, markup, sanitization mode,
and parser. Per-instance IDs and labels leave the cached tree unchanged.
Markup serializes when rendering needs it, and label updates reuse the
serialized children that did not change. `cache={false}` skips reuse.
[MIT](./LICENSE)
