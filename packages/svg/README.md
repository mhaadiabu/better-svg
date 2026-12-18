# @mhaadi/svg

Inline SVG rendering for React, React Native, Vue, Svelte, Solid, Astro, and Angular.

Load SVG markup, data URLs, or remote URLs. Render local assets and registered catalog icons by name. Sanitization and per-instance ID scoping are enabled by default.

[Documentation](https://svg.mhaadi.dev/docs) · [Source](https://github.com/mhaadiabu/better-svg) · [Changelog](https://github.com/mhaadiabu/better-svg/blob/main/packages/svg/CHANGELOG.md)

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

Requires `react-native` and `react-native-svg` as peer dependencies.

```tsx
import { SVG } from "@mhaadi/svg/react-native";

<SVG
  src="https://cdn.example.com/icon.svg"
  width={24}
  height={24}
  color="#111827"
/>
<SVG name="logo" width={24} height={24} />
```

The renderer parses the SVG into an AST and emits a `react-native-svg` tree
(`Svg`, `Path`, `Rect`, `Circle`, `Ellipse`, `Line`, `Polyline`, `Polygon`,
`Text`, gradients, `ClipPath`, `Mask`, `Defs`, `Use`, `Symbol`, `Image`).
Inline styles and `class` are translated into React Native style objects.

## Vue 3

```vue
<script setup lang="ts">
import { SVG } from "@mhaadi/svg/vue";
</script>

<template>
  <SVG src="https://cdn.example.com/icon.svg" :width="24" :height="24" />
  <SVG name="logo" class="h-6 w-6" />
</template>
```

Loading and fallback are exposed as named slots:

```vue
<SVG src="/icon.svg">
  <template #loading>Loading…</template>
  <template #fallback>Failed</template>
</SVG>
```

`svg-load` and `svg-error` events are emitted when the markup resolves or fails.

## Svelte 5

```svelte
<script lang="ts">
  import { SVG } from "@mhaadi/svg/svelte";
</script>

<SVG src="https://cdn.example.com/icon.svg" width="24" height="24" />
<SVG name="logo" class="h-6 w-6" />

<SVG src="/icon.svg">
  {#snippet loading()}Loading…{/snippet}
  {#snippet fallback()}Failed{/snippet}
</SVG>
```

## Solid

Requires Solid 1.9+.

```tsx
import { SVG } from "@mhaadi/svg/solid";

<SVG
  src={iconUrl()}
  width={24}
  height={24}
  class="text-current"
  loading={<span>Loading...</span>}
  fallback={<span>Failed to load</span>}
  onSvgError={(error) => console.error(error)}
/>;
```

Source changes cancel pending loads. Root SVG attributes and events accept
Solid bindings. `style` accepts a CSS string. Server rendering shows the
loading content and resolves the SVG on the client.

## Astro

Requires Astro 5+. Renders during the build or server request and ships no
client JavaScript.

```astro
---
import SVG from "@mhaadi/svg/astro";
import logo from "./assets/svg/logo.svg?raw";
---

<SVG src={logo} width={24} height={24} class="text-current">
  <span slot="fallback">Failed to load</span>
</SVG>
```

Use `?raw` for local files in static builds. Relative URLs resolve against
`Astro.url` and require an asset server reachable during rendering. Cross-origin
URLs require an explicit `allowedOrigins` list, such as
`allowedOrigins={["https://cdn.example.com"]}`. HTTP redirects are rejected.
Use trusted, fixed origins when accepting request-derived URLs. Inline markup
and SVG data URLs work on the server. Callbacks
also run on the server. Astro has a fallback slot and no client loading state.

Register raw local SVGs to use `name` without fetching:

```astro
---
import SVG, { registerLocalSvgs } from "@mhaadi/svg/astro";

registerLocalSvgs(import.meta.glob("/src/assets/svg/**/*.svg", {
  eager: true,
  query: "?raw",
  import: "default",
}));
---

<SVG name="logo" width={24} height={24} />
```

## Angular

Requires Angular 20+. Import the standalone `SVG` component to use
`<better-svg>`.

```ts
import { Component } from "@angular/core";
import { SVG } from "@mhaadi/svg/angular";

@Component({
  selector: "app-root",
  imports: [SVG],
  template: `
    <ng-template #pending>Loading...</ng-template>
    <ng-template #failed>Failed to load</ng-template>
    <better-svg
      src="/icon.svg"
      [width]="24"
      [height]="24"
      [loading]="pending"
      [fallback]="failed"
      svgClass="text-current"
      [ariaHidden]="true"
    />
  `,
})
export class AppComponent {}
```

Inputs use signals. `svgClass` and `svgStyle` apply to the inner SVG.
`ariaLabel` and `ariaHidden` set its accessibility attributes. `(svgLoad)`
emits the original markup and `(svgError)` emits an `Error`. Server rendering
shows the loading template and resolves the SVG on the client.

## Props

| Prop           | Type                       | Description                                   |
| -------------- | -------------------------- | --------------------------------------------- |
| `src`          | `string`                   | Inline SVG string, `data:` URL, or remote URL |
| `name`         | `SvgName`                  | Resolve a local SVG by name (no extension)    |
| `sanitize`     | `boolean` (default `true`) | Remove unsafe SVG content before rendering    |
| `cache`        | `boolean` (default `true`) | Cache remote SVG markup in memory             |
| `size`         | `string` or `number`       | Set width and height together                 |
| `title`        | `string`                   | Accessible SVG title text                     |
| `desc`         | `string`                   | Accessible SVG description text               |
| `fetchOptions` | `RequestInit`              | Options passed to `fetch`                     |
| `loading`      | slot / `ReactNode`         | Render while SVG is loading or parsing        |
| `fallback`     | slot / `ReactNode`         | Render when loading fails                     |
| `onSvgLoad`    | function                   | Called when SVG markup is resolved            |
| `onSvgError`   | function                   | Called when loading or parsing fails          |

React Native also accepts `width`, `height`, `color`, `fill`, `stroke`, and
`strokeWidth` overrides. Vue, Svelte, and Angular accept a focused set of root-level SVG
attributes (including `width`, `height`, `viewBox`, `fill`, `stroke`,
`role`, `aria-label`, `aria-hidden`). Solid and Astro accept native SVG
attributes. `fill` and `stroke` also rewrite matching hardcoded values on
descendants, so a caller-provided color wins over embedded presentation
attributes. `none` values and gradient references are preserved. Angular uses `svgLoad` and `svgError` outputs instead of callback
props, and `TemplateRef` inputs for loading and fallback.

Remote markup caching is shared across adapters and limited to 500 entries.
Concurrent URL loads share one request when caching is enabled and the response
is explicitly public. Each caller can cancel independently. The request is
aborted when every caller cancels. Redirect policies use separate requests and
cache entries.

Callers initially wait for the response headers to establish its cache policy.
When the first request fails or its headers rule out sharing, joined callers
start independent requests. Sharing and caching require `Cache-Control: public`
and skip responses with `Vary`, `private`, `no-store`, or `no-cache`. Browser
CORS responses also skip sharing because their headers can hide `Vary`.
Custom `fetchOptions` and `cache={false}` bypass this coordination.

## Entry points

| Import                          | Framework              |
| ------------------------------- | ---------------------- |
| `@mhaadi/svg`                   | React (default)        |
| `@mhaadi/svg/react`             | React 18+              |
| `@mhaadi/svg/react-native`      | React Native           |
| `@mhaadi/svg/vue`               | Vue 3                  |
| `@mhaadi/svg/svelte`            | Svelte 5 (runes)       |
| `@mhaadi/svg/solid`             | Solid 1.9+             |
| `@mhaadi/svg/astro`             | Astro 5+               |
| `@mhaadi/svg/angular`           | Angular 20+            |
| `@mhaadi/svg/vite`              | Vite registration      |
| `@mhaadi/svg/vite/plugin`       | Vite 5+ config plugin  |
| `@mhaadi/svg/astro/integration` | Astro local discovery  |
| `@mhaadi/svg/local`             | Local SVG registration |
| `@mhaadi/svg/catalog`           | Icon package catalog   |
| `@mhaadi/svg/catalog-types`     | Generated name unions  |

React Native requires `react-native` and `react-native-svg` as peer dependencies.

## Internal IDs

Each component instance rewrites IDs and their local references so repeated SVGs
can use gradients, masks, and clip paths without collisions. This also updates
fragment links, CSS `url(#...)` values, accessibility ID lists, and animation
timing references. The cached parse keeps its original IDs.

Set `uniqueIds={false}` when external styles or other SVGs intentionally reference
the original IDs. In Vue use `:unique-ids="false"`, and in Angular use
`[uniqueIds]="false"`. The load callback still receives the original markup.

## Security

`sanitize` is enabled by default. Sanitization is an element allowlist: only
static SVG elements survive, so scripts, embedded HTML, stylesheets, and
animation elements are removed wholesale, along with every event-handler
attribute whose local name starts with `on`, in any namespace (`xlink:onclick`
included). Href-like attributes are also matched by namespace-resolved local
name, so `xlink:href` and re-prefixed variants such as `evil:href` are checked
exactly like `href`, and the rules differ per element:

| Element                | Allowed href targets                                                                                                           | Anything else                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<use>`                | same-document fragments (`#id`, empty)                                                                                         | stripped, including remote `https:` and protocol-relative references                                                                                                            |
| `<image>`, `<feImage>` | same-document fragments (`#id`, empty), relative and remote URLs (protocol-relative included), `blob:`, non-SVG `data:image/*` | `data:image/svg+xml` stripped in all spellings, including `svg+xml-compressed`                                                                                                  |
| `<a>`                  | same-document fragments (`#id`, empty), remote, relative, `blob:`                                                              | every `data:` target stripped                                                                                                                                                   |
| other elements         | same-document fragments (`#id`, empty), remote, relative, `blob:`, `data:image/*`                                              | unknown schemes stripped                                                                                                                                                        |
| `style` attribute      | `url(#...)` same-document fragments, with CSS escapes decoded before checking                                                  | remote and `data:` targets, malformed CSS URL syntax, whitespace-separated `url (...)`, and resource-selection functions such as `image-set()`, `image()`, and `src()` stripped |

Keep it on for any untrusted SVG input.

Styles containing rejected values are dropped as a whole. Valid XLink aliases are
serialized with the canonical `xlink:` prefix so references survive HTML insertion
and ID rewriting. Sanitization is not a no-network guarantee. The image and link
URL permissions in the table still apply; use CSP to restrict requests further.

Set `sanitize={false}` only for fully-trusted SVG you control; the rendered
markup then bypasses the strip pass and can carry inline scripts and event
handlers.

Details: https://svg.mhaadi.dev/docs#security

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

[MIT](./LICENSE)
