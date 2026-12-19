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

When running `next build apps/web` from a monorepo root, set
`root: resolve("apps/web")` in the second argument to `withSvg` (import
`resolve` from `node:path`). The default root is `process.cwd()`.

Set `dirs` to change the local folders. `precompiled: true` keeps the
original registered XML for load callbacks, and `"tree"` ships a packed tree
with reserialized XML. Install `svgo` to use `svgo: true` or declarative
options. For SVGO callbacks or custom plugins, set `svgoConfig` to a
project-relative Node module that default-exports the same SVGO option
accepted by `svgPlugin`.

Existing SVG loaders must exclude `?better-svg` so they do not transform the same
file twice. For webpack rules (including SVGR), add
`resourceQuery: { not: [/^\?better-svg$/] }` alongside any existing query
conditions. For Turbopack `"*.svg"` rules, combine the existing condition with
`{ not: { query: /^\?better-svg$/ } }` using `{ all: [...] }`.
The wrapper preserves existing rules and configuration; it does not rewrite
third-party SVG loaders.

[Next.js setup examples](https://svg.mhaadi.dev/docs?fw=react#nextjs)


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

### Shared static sprites (React, opt-in)

Set `svgPlugin({ staticSprite: true })` to emit same-origin external symbol assets
for compatible `?better-svg` imports in production builds. Repeated instances
reference the same asset with `<use>`. Source is sanitised before emission.
Root props, refs and per-instance title/description remain on each outer SVG.
Explicit fill/stroke overrides use the original inline renderer. Development,
absolute or relative asset bases, source IDs, namespaced attributes, embedded styles, classes, references and
non-geometric artwork also retain inline rendering. No document-global host is
created, so instances need no registration or cleanup and roots share no mutable
registry. SSR emits the asset reference; the browser fetches it before displaying
its contents, which can delay first paint compared with inline markup.

Document CSS selectors cannot target paths inside an external symbol. Styling
must target the wrapper and use inherited properties such as currentColor.
Descendant mutation and descendant event targets are unavailable in sprite mode.
Do not opt in when those behaviours are required. The default remains inline.

### Pre-render static content

For ID-free `?better-svg` React imports, `svgPlugin({ staticContent: true })`
pre-renders the invariant child markup at build time. First renders can skip
unpacking the artwork tree and serializing children. Colour overrides, titles,
descriptions, root IDs, refs and callbacks retain their normal behaviour through
the existing runtime fallback. Artwork containing IDs uses the normal path.

This option defaults to false: it includes both rendered markup and the fallback
tree, increasing delivered bytes. Use it when first-render CPU matters more than
payload size, and measure your own artwork. It does not enable shared symbols.

When both options are enabled, eligible sprites take precedence. Other ID-free imports can use pre-rendered content. Explicit paint overrides on sprites use the packed inline fallback.

## License

[MIT](./LICENSE)
