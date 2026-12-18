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
