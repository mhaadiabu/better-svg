### Added

- Use `withSvg()` with Next.js and either Turbopack or webpack to discover local SVGs, register catalog icons, and generate TypeScript suggestions. Local edits refresh during development, and production builds load runtime-selected icons on demand.
- Import an SVG with `?better-svg` in a Next.js Client Component to include inline artwork in the initial HTML. Configure SVGO and precompilation through `withSvg()`.
- Enable `staticContent` in Vite to pre-render React SVG imports without IDs. The component can still render from the SVG tree when presentation overrides require it.
- Enable `staticSprite` in Vite to share compatible React artwork through same-origin external sprites. Incompatible artwork stays inline.

### Changed

- Reuse unchanged artwork when scoping sparse references, with less temporary serialization cache work.
- Avoid allocating presentation caches for artwork without title or description overrides.
- Skip asynchronous load notification work for immediately available React artwork when no matching callback is supplied.
- Ship less JavaScript for static React imports and large precompiled icon registries.
- Reduce memory use during Vite scans and reuse catalog results, optimized artwork, and precompiled SVGs across rebuilds.
- Speed up serialization and repeated ID scoping by reusing unchanged artwork and cached reference locations. Changing paint alone no longer requires rescoping IDs.
- Reduce cache lookup work and reuse decoded SVG data URLs across React, Astro, and shared runtime loaders when caching is enabled.
- Avoid deep reactivity overhead for SVG artwork in Vue and Svelte.

### Fixed

- Keep artwork with namespaced attributes inline and use inline rendering with relative Vite base paths so server and client URLs agree.
- Preserve visible artwork outside the viewBox when rendering shared sprites.

### Security

- Sanitize pre-rendered static content and its fallback tree together so discarded elements, event attributes, and unsafe root styles stay out of generated modules.

**Full Changelog**: https://github.com/mhaadiabu/better-svg/compare/@mhaadi/svg@0.5.1...@mhaadi/svg@0.6.0
