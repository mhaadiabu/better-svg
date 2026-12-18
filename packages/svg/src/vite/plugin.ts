import { createHash } from "node:crypto";
import { readdir, readFile, realpath, stat } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin, ViteDevServer } from "vite";
import { runSvgoPass, type SvgoOption } from "./svgo.js";
import {
  createCatalogScanner,
  scanCatalogNames,
  scanExtensions,
  scanLocalSvgNames,
  type ScanResult,
  type ScanHint,
} from "./scan.js";
import {
  collectionIconNames,
  installedCollections,
  clearCatalogCache,
  collectionSourcePackages,
  installedCollectionRoot,
  resolveIconSource,
} from "../core/catalog.js";
import { writeCatalogNameTypes, type CatalogNameEntry } from "../core/names-codegen.js";

export type CatalogScanOptions = {
  include?: string[];
  exclude?: string[];
  searchPaths?: string[];
  strict?: boolean;
  maxFileBytes?: number;
  /** Generated name types. Defaults to src/svg-catalog.d.ts when src exists, or svg-catalog.d.ts at the root. Pass a relative path or false to override. */
  types?: boolean | string;
  collections?: readonly string[];
};

const pluginPrefix = "[@mhaadi/svg]";
const deferredRegistryPrefix = "\0better-svg:deferred-local:";
const devRegistryId = "\0better-svg:dev-local.js";

const validatePathList = (kind: string, entries: readonly string[]) => {
  if (!Array.isArray(entries) || entries.some((entry) => typeof entry !== "string")) {
    throw new Error(`${kind} must be an array of relative paths.`);
  }
  for (const entry of entries) {
    if (
      !entry ||
      entry.startsWith("/") ||
      entry.includes("\\") ||
      entry.split("/").includes("..") ||
      /[*?{}[\]]/.test(entry)
    ) {
      throw new Error(`${kind} must be paths relative to the project root without globs or '..'.`);
    }
  }
};

export const resolveCatalogOptions = (
  option: CatalogScanOptions | boolean | undefined,
): CatalogScanOptions | undefined => {
  // Catalog scanning is on by default: an omitted option scans with the
  // standard defaults and registers only what resolves, so unused
  // collections emit nothing and the output stays byte-identical.
  // `catalog: false` is the explicit opt-out.
  if (option === false) return undefined;
  const chosen =
    option === true || option === undefined
      ? {}
      : (() => {
          if (typeof option !== "object" || option === null || Array.isArray(option)) {
            throw new Error(
              "The catalog option must be true, false, or an object of scan options.",
            );
          }
          return option;
        })();
  validatePathList("Catalog scan directories", chosen.include ?? ["."]);
  validatePathList("Catalog excluded directories", chosen.exclude ?? []);
  if (
    chosen.searchPaths !== undefined &&
    (!Array.isArray(chosen.searchPaths) ||
      chosen.searchPaths.some((path) => typeof path !== "string" || !path))
  ) {
    throw new Error("Catalog searchPaths must be an array of non-empty paths.");
  }
  if (chosen.strict !== undefined && typeof chosen.strict !== "boolean") {
    throw new Error("The catalog option strict must be a boolean.");
  }
  if (
    chosen.maxFileBytes !== undefined &&
    (typeof chosen.maxFileBytes !== "number" ||
      !Number.isFinite(chosen.maxFileBytes) ||
      chosen.maxFileBytes <= 0)
  ) {
    throw new Error("The catalog option maxFileBytes must be a positive number of bytes.");
  }
  if (chosen.types !== undefined && chosen.types !== false && chosen.types !== true) {
    if (typeof chosen.types !== "string") {
      throw new Error("The catalog option types must be true or a relative .d.ts path.");
    }
    if (
      !chosen.types.endsWith(".d.ts") ||
      chosen.types.startsWith("/") ||
      chosen.types.includes("\\") ||
      chosen.types.split("/").includes("..") ||
      /[*?{}[\]]/.test(chosen.types)
    ) {
      throw new Error(
        "Catalog types path must be a relative path ending in .d.ts without globs or '..'.",
      );
    }
  }
  if (
    chosen.collections !== undefined &&
    (!Array.isArray(chosen.collections) ||
      chosen.collections.some(
        (collection) => typeof collection !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(collection),
      ))
  ) {
    throw new Error(
      "Catalog collections must be an array of collection prefixes, such as ['lucide'].",
    );
  }
  return chosen;
};

export type SvgPluginOptions = {
  dirs?: string[];
  pruneLocal?: boolean;
  svgo?: SvgoOption;
  precompiled?: boolean | "tree";
  staticSprite?: boolean;
  staticContent?: boolean;
  /**
   * Catalog source scan. On by default; `false` disables it and an
   * object adjusts scope (`include`, `exclude`, `strict`,
   * `maxFileBytes`, `searchPaths`, `types`, `collections`).
   */
  catalog?: boolean | CatalogScanOptions;
};

export type LocalSvgOptions = SvgPluginOptions;

export type { SvgoOptions, SvgoOption } from "./svgo.js";

type SvgCompiler = {
  compile: (
    name: string,
    markup: string,
    mode: "tree" | "registry" | "legacy" | "static" | "static-content",
  ) => string;
  registryTokens: string;
};

const emitRegistration = (
  entries: Map<string, string>,
  precompile?: { mode: true | "tree"; compiler: SvgCompiler },
) => {
  if (precompile?.mode === "tree") {
    const { compile, registryTokens } = precompile.compiler;
    const useTokens = entries.size >= 64;
    const mode = useTokens ? "registry" : "tree";
    const trees = Array.from(
      entries,
      ([name, markup]) => `[${JSON.stringify(name)},${compile(name, markup, mode)}]`,
    );
    return `\nregisterLocalSvgTrees([${trees.join(",")}]${useTokens ? registryTokens : ""});\n`;
  }
  const markup = Object.fromEntries(entries);
  let registration = "{ override: false }";
  if (precompile) {
    const { compile } = precompile.compiler;
    const trees = Object.keys(markup).map(
      (name) => `${JSON.stringify(name)}:${compile(name, markup[name]!, "legacy")}`,
    );
    registration = `{"override":false,"precompiled":{${trees.join(",")}}}`;
  }
  return `\nregisterLocalSvgs(${JSON.stringify(markup)}, ${registration});\n`;
};

const createSvgArtifactCache = () => {
  const capacity = 12 * 1024 * 1024;
  const entries = new Map<string, { source: string; output: string; bytes: number }>();
  let used = 0;
  return {
    get(key: string, source: string) {
      const hit = entries.get(key);
      if (hit?.source !== source) return;
      entries.delete(key);
      entries.set(key, hit);
      return hit.output;
    },
    set(key: string, source: string, output: string) {
      const replaced = entries.get(key);
      if (replaced) {
        entries.delete(key);
        used -= replaced.bytes;
      }
      const bytes = 128 + 2 * (key.length + source.length + output.length);
      if (bytes > capacity) return output;
      while (used + bytes > capacity) {
        const oldest = entries.keys().next().value!;
        used -= entries.get(oldest)!.bytes;
        entries.delete(oldest);
      }
      entries.set(key, { source, output, bytes });
      used += bytes;
      return output;
    },
  };
};

export type CatalogOutcome = {
  resolved: Map<string, string>;
  typos: { collection: string; names: string[] }[];
  uninstalled: { collection: string; sample: string }[];
  hints: ScanHint[];
  files: number;
  filesBy: Map<string, string[]>;
};

const collectionOf = (name: string) => name.slice(0, Math.max(0, name.indexOf(":")));

export const classifyScan = (
  result: ScanResult,
  searchPaths: readonly string[],
): CatalogOutcome => {
  const resolved = new Map<string, string>();
  const unresolved = new Map<string, string[]>();
  for (const name of result.names) {
    const markup = resolveIconSource(name, { searchPaths });
    if (markup) {
      resolved.set(name, markup);
      continue;
    }
    const collection = collectionOf(name);
    const names = unresolved.get(collection);
    if (names) names.push(name);
    else unresolved.set(collection, [name]);
  }
  const typos: CatalogOutcome["typos"] = [];
  const uninstalled: CatalogOutcome["uninstalled"] = [];
  const installed = new Map<string, boolean>();
  const isInstalled = (collection: string) => {
    const cached = installed.get(collection);
    if (cached !== undefined) return cached;
    const found = installedCollectionRoot(collection, searchPaths) !== undefined;
    installed.set(collection, found);
    return found;
  };
  const groups = [...unresolved].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [collection, names] of groups) {
    if (isInstalled(collection)) typos.push({ collection, names });
    else {
      const sample = names.find((name) => result.explicitNames.has(name));
      if (sample) uninstalled.push({ collection, sample });
    }
  }
  const known = new Set([
    ...[...resolved.keys()].map(collectionOf),
    ...[...result.explicitNames].map(collectionOf),
  ]);
  const hints = result.dynamic.filter((hint) => {
    return hint.explicit || known.has(hint.collection) || isInstalled(hint.collection);
  });
  return {
    resolved,
    typos,
    uninstalled,
    hints,
    files: result.files,
    filesBy: result.filesBy,
  };
};

export const svgPlugin = (options: SvgPluginOptions = {}): Plugin => {
  const dirs = options.dirs ?? ["src/assets/svg", "app/assets/svg"];
  const artifacts = createSvgArtifactCache();
  let compiler: Promise<SvgCompiler> | undefined;
  const loadCompiler = () =>
    (compiler ??= import("./precompile.js")
      .then(
        ({
          buildPackedRegistrySvg,
          buildPackedSvg,
          buildPrecompiledSvg,
          buildStaticSvgArtifact,
          registrySvgTokens,
        }): SvgCompiler => ({
          registryTokens: `,${JSON.stringify(registrySvgTokens)}`,
          compile(name, markup, mode) {
            const key = `${mode}:${name}`;
            const cached = artifacts.get(key, markup);
            if (cached !== undefined) return cached;
            if (mode === "static-content") {
              const { node, content } = buildStaticSvgArtifact(markup, name);
              return artifacts.set(
                key,
                markup,
                `${JSON.stringify(node)}${content ? `,{compiled:${JSON.stringify(content)}}` : ""}`,
              );
            }
            const artifact =
              mode === "legacy"
                ? buildPrecompiledSvg(markup, name)
                : mode === "registry"
                  ? buildPackedRegistrySvg(markup, name)
                  : buildPackedSvg(markup, name, mode === "static");
            return artifacts.set(key, markup, JSON.stringify(artifact));
          },
        }),
      )
      .catch((cause: unknown) => {
        compiler = undefined;
        throw cause;
      }));
  const optimizeSvg = async (markup: string, name: string) => {
    const svgo = options.svgo;
    if (!svgo) return markup;
    const key = `svgo:${name}`;
    const cached = svgo === true ? artifacts.get(key, markup) : undefined;
    if (cached !== undefined) return cached;
    try {
      const output = await runSvgoPass(markup, name, svgo);
      return svgo === true ? artifacts.set(key, markup, output) : output;
    } catch (cause) {
      if (cause instanceof Error)
        throw new Error(`SVGO pass failed for "${name}": ${cause.message}`, { cause });
      throw cause;
    }
  };
  if (
    dirs.some(
      (dir) =>
        !dir ||
        dir.startsWith("/") ||
        dir.includes("\\") ||
        dir.split("/").includes("..") ||
        /[*?{}[\]]/.test(dir),
    )
  ) {
    throw new Error(
      "SVG directories must be paths relative to the project root without globs or '..'.",
    );
  }
  const catalogOptions = resolveCatalogOptions(options.catalog);
  const catalogStrict = catalogOptions?.strict === true;
  let root = "";
  let spriteAssetsAllowed = true;
  let pruneLocal = false;
  let devServer: ViteDevServer | undefined;
  const deferredRegistries = new Map<string, string>();
  const deferredRegistryByPath = new Map<string, string>();
  const scanState: { dirty: boolean; outcome?: CatalogOutcome } = { dirty: true };
  let lastRegistration: { resolved: CatalogOutcome["resolved"]; strictTypos?: string } | undefined;
  const reported = new Set<string>();
  const searchPaths = () => catalogOptions?.searchPaths ?? [root];

  const report = (emit: ((message: string) => void) | undefined, message: string) => {
    if (reported.has(message)) return;
    reported.add(message);
    if (emit) emit(message);
    else console.warn(message);
  };

  const announce = (message: string) => {
    if (reported.has(message)) return;
    reported.add(message);
    console.log(message);
  };

  const scanInDev = createCatalogScanner();
  const runScan = async (addDirectory?: (path: string) => void) => {
    scanState.dirty = false;
    const scan = devServer ? scanInDev : scanCatalogNames;
    return scan(root, catalogOptions, addDirectory ? { onDirectory: addDirectory } : undefined);
  };

  let scanQueue = Promise.resolve();
  const ensureOutcome = (fresh: boolean, addDirectory?: (path: string) => void) => {
    const result = scanQueue.then(async () => {
      if (fresh || scanState.dirty || !scanState.outcome) {
        scanState.outcome = classifyScan(await runScan(addDirectory), searchPaths());
      }
      return scanState.outcome;
    });
    scanQueue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  };

  const registration = (outcome: CatalogOutcome) => ({
    resolved: outcome.resolved,
    strictTypos: catalogStrict ? JSON.stringify(outcome.typos) : undefined,
  });

  const sameRegistration = (
    previous: NonNullable<typeof lastRegistration>,
    current: NonNullable<typeof lastRegistration>,
  ) => {
    if (
      previous.strictTypos !== current.strictTypos ||
      previous.resolved.size !== current.resolved.size
    )
      return false;
    for (const [name, markup] of current.resolved) {
      if (previous.resolved.get(name) !== markup) return false;
    }
    return true;
  };

  const emitCatalogReport = (outcome: CatalogOutcome, warn?: (message: string) => void) => {
    for (const entry of outcome.typos) {
      const details = entry.names
        .slice(0, 4)
        .map((name) => {
          const hits = outcome.filesBy.get(name) ?? [];
          const shown = hits.slice(0, 2).join(", ");
          return `${name}${shown ? ` (${shown}${hits.length > 2 ? ", and more" : ""})` : ""}`;
        })
        .join(", ");
      report(
        warn,
        `${pluginPrefix} catalog names did not resolve, but the collection is installed: ${details}. Fix the spelling; the name renders the fallback state until registered.`,
      );
    }
    for (const entry of outcome.uninstalled) {
      const packages = collectionSourcePackages(entry.collection);
      const primary = packages[0];
      const rest = packages.slice(1);
      const where = outcome.filesBy.get(entry.sample)?.[0] ?? "the project";
      report(
        warn,
        `${pluginPrefix} catalog collection "${entry.collection}" is referenced (e.g. ${entry.sample} in ${where}) but no icon source package is installed. Add ${primary}${rest.length ? ` (or ${rest.join(", ")})` : ""} and rerun.`,
      );
    }
    for (const hint of outcome.hints) {
      report(
        warn,
        `${pluginPrefix} dynamic catalog name at ${hint.file}:${hint.line} (\`${hint.snippet}\`). Scanning resolves literal names only; use registerCatalogIcons in Node build code, or generate a client map with bundleCatalogIcons and registerLocalSvgs. Otherwise the /assets/svg/{name}.svg fallback is used.`,
      );
    }
  };

  const syncCatalogTypes = () => {
    const option = catalogOptions?.types;
    if (!catalogOptions || option === false || !root) return;
    let label = "svg-catalog.d.ts";
    if (typeof option === "string") label = option;
    else if (statSync(resolve(root, "src"), { throwIfNoEntry: false })?.isDirectory()) {
      label = `src/${label}`;
    }
    const collections =
      catalogOptions.collections ?? installedCollections({ searchPaths: searchPaths() });
    const entries: CatalogNameEntry[] = [];
    for (const collection of [...new Set(collections)].sort()) {
      const names = collectionIconNames(collection, { searchPaths: searchPaths() });
      if (names.length > 0) entries.push([collection, names]);
    }
    if (writeCatalogNameTypes(resolve(root, label), entries) === "written") {
      const totals = entries
        .map(([collection, names]) => `${collection}: ${names.length}`)
        .join(", ");
      announce(
        `${pluginPrefix} catalog name types written to ${label} (${totals || "no installed icons"})`,
      );
    }
  };

  const strictError = (outcome: CatalogOutcome) => {
    const names = outcome.typos.flatMap((entry) => entry.names);
    const files = [
      ...new Set(
        outcome.typos.flatMap((entry) =>
          entry.names.flatMap((name) => outcome.filesBy.get(name) ?? []),
        ),
      ),
    ]
      .slice(0, 3)
      .join(", ");
    return new Error(
      `No source found for these catalog icons: ${names.join(", ")} (catalog scan strict mode). The collections are installed; check the spelling in ${files || "the scanned sources"}.`,
    );
  };

  const watchedDirectories = new Set<string>();
  const watchedFiles = new Set<string>();
  const containsSvg = (file: string) =>
    watchedFiles.has(file) ||
    (file.endsWith(".svg") &&
      [...dirs.map((dir) => resolve(root, dir)), ...watchedDirectories].some((dir) =>
        file.startsWith(`${dir}${sep}`),
      ));

  const scannedSourceRoot = () => `${root.replace(/\\/g, "/")}/`;

  return {
    name: "@mhaadi/svg",
    enforce: "pre",
    config: (config) => {
      if (options.staticSprite && config?.base !== undefined)
        spriteAssetsAllowed = config.base.startsWith("/") && !config.base.startsWith("//");
      return {
        ssr: { noExternal: ["@mhaadi/svg"] },
        optimizeDeps: { exclude: ["@mhaadi/svg"] },
      };
    },
    configResolved(config) {
      root = config.root;
      if (options.staticSprite)
        spriteAssetsAllowed &&=
          (config.base ?? "/").startsWith("/") && !(config.base ?? "/").startsWith("//");
      pruneLocal = config.command === "build" && options.pruneLocal !== false;
      clearCatalogCache();
      syncCatalogTypes();
    },
    configureServer(server) {
      devServer = server;
      const refresh = (file: string) => {
        if (!containsSvg(file)) return;
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: "full-reload" });
      };
      let pending: ReturnType<typeof setTimeout> | undefined;
      let closed = false;
      const warn = (message: string) => server.config.logger.warn(message);
      const dependencyFiles = new Set<string>();
      for (const searchPath of searchPaths()) {
        let directory = resolve(searchPath);
        for (;;) {
          for (const name of [
            "package.json",
            "pnpm-lock.yaml",
            "package-lock.json",
            "yarn.lock",
            "bun.lock",
            "bun.lockb",
          ]) {
            const file = resolve(directory, name);
            if (existsSync(file)) dependencyFiles.add(file);
          }
          const parent = dirname(directory);
          if (parent === directory) break;
          directory = parent;
        }
      }
      if (catalogOptions) server.watcher.add([...dependencyFiles]);
      const recatalog = (file: string) => {
        if (!catalogOptions) return;
        const dependencyChanged = dependencyFiles.has(resolve(file));
        const path = file.replace(/\\/g, "/");
        const dot = path.lastIndexOf(".");
        const extension = dot < 0 ? "" : path.slice(dot + 1).toLowerCase();
        if (
          !dependencyChanged &&
          (!scanExtensions.has(extension) || !path.startsWith(scannedSourceRoot()))
        )
          return;
        const localPath = relative(root, file).split(sep).join("/");
        const included = catalogOptions.include ?? ["."];
        const inDirectory = (directory: string) => {
          const path = relative(root, resolve(root, directory)).split(sep).join("/");
          return !path || localPath === path || localPath.startsWith(`${path}/`);
        };
        if (
          !dependencyChanged &&
          (!included.some(inDirectory) || catalogOptions.exclude?.some(inDirectory))
        )
          return;
        if (
          !dependencyChanged &&
          (localPath.split("/").includes("node_modules") || file.endsWith(".d.ts"))
        )
          return;
        if (dependencyChanged) clearCatalogCache();
        scanState.dirty = true;
        if (pending) clearTimeout(pending);
        pending = setTimeout(() => {
          pending = undefined;
          void (async () => {
            if (!root || closed) return;
            const outcome = await ensureOutcome(true);
            if (closed) return;
            syncCatalogTypes();
            emitCatalogReport(outcome, warn);
            if (catalogStrict && outcome.typos.length > 0) {
              server.ws.send({
                type: "error",
                err: { message: strictError(outcome).message, stack: "", plugin: "@mhaadi/svg" },
              });
            }
            const previous = lastRegistration;
            lastRegistration = registration(outcome);
            if (previous && sameRegistration(previous, lastRegistration)) return;
            server.moduleGraph.invalidateAll();
            server.ws.send({ type: "full-reload" });
          })().catch((cause: unknown) => {
            if (!closed)
              warn(
                `${pluginPrefix} catalog scan failed: ${cause instanceof Error ? cause.message : String(cause)}`,
              );
          });
        }, 50);
      };
      const onEvent = (file: string) => {
        refresh(file);
        recatalog(file);
      };
      for (const dir of dirs) server.watcher.add(resolve(root, dir));
      server.watcher.on("add", onEvent).on("change", onEvent).on("unlink", onEvent);
      server.httpServer?.once("close", () => {
        closed = true;
        if (pending) clearTimeout(pending);
        server.watcher.off("add", onEvent).off("change", onEvent).off("unlink", onEvent);
      });
    },
    resolveId(id) {
      if (id === devRegistryId || deferredRegistries.has(id)) return id;
    },
    async load(id) {
      if (id === devRegistryId) return "";
      const registry = deferredRegistries.get(id);
      if (registry !== undefined) return registry;
      if (!id.endsWith(".svg?better-svg")) return;
      const path = id.slice(0, -"?better-svg".length);
      this.addWatchFile(path);
      if (devServer) {
        const { isFileServingAllowed, normalizePath } = await import("vite");
        if (typeof isFileServingAllowed !== "function") {
          this.error("Static SVG imports in development require Vite filesystem authorization.");
        }
        if (
          !isFileServingAllowed(normalizePath(path), devServer) ||
          !isFileServingAllowed(normalizePath(await realpath(path)), devServer)
        ) {
          this.error("Static SVG import is outside Vite's allowed filesystem paths.");
        }
      }
      const name = relative(root, path).split(sep).join("/").slice(0, -4);
      const source = await optimizeSvg(await readFile(path, "utf8"), name);
      const { compile } = await loadCompiler();
      let args: string;
      if (options.staticSprite && spriteAssetsAllowed && !devServer) {
        const { buildStaticSvgArtifact } = await import("./precompile.js");
        const { node, sheet, content } = buildStaticSvgArtifact(
          source,
          name,
          true,
          !!options.staticContent,
        );
        args = JSON.stringify(node);
        if (sheet) {
          const sprite = this.emitFile({ type: "asset", name: "sprite.svg", source: sheet });
          args += `,{sprite:import.meta.ROLLUP_FILE_URL_${sprite}+"#artwork"}`;
        } else if (content) args += `,{compiled:${JSON.stringify(content)}}`;
      } else {
        args = compile(name, source, options.staticContent ? "static-content" : "static");
      }
      const runtime = fileURLToPath(new URL("../react-static.js", import.meta.url)).replace(
        /\\/g,
        "/",
      );
      return `import { createStaticSvg } from ${JSON.stringify(runtime)};
export default /* @__PURE__ */ createStaticSvg(${args});`;
    },
    async transform(code, id, transformOptions) {
      const [path = ""] = id.replace(/\\/g, "/").split("?");
      const isDevRegistry = id === devRegistryId;
      if (
        !isDevRegistry &&
        (path.startsWith("\0") ||
          !/(?:\/@mhaadi\/svg|\/packages\/svg)\/(?:dist|src)\/core\/local\.(?:js|ts)$/.test(path))
      )
        return;
      if (
        !isDevRegistry &&
        devServer &&
        !transformOptions?.ssr &&
        this.environment?.config.consumer !== "server"
      ) {
        // Vite can cache this dependency as immutable, so keep the generated data in a virtual module.
        return {
          code: `${code}\nimport registerDevSvgs from ${JSON.stringify(devRegistryId)};\nregisterDevSvgs(registerLocalSvgs, registerLocalSvgTrees);\n`,
          map: null,
        };
      }
      const precompileMode = options.precompiled;
      const loadingCompiler = precompileMode ? loadCompiler() : undefined;
      // The traversal can fail before it reaches registration.
      void loadingCompiler?.catch(() => {});
      const usedNames =
        pruneLocal &&
        !transformOptions?.ssr &&
        this.environment?.config.consumer !== "server" &&
        dirs.some((dir) => existsSync(resolve(root, dir)))
          ? await scanLocalSvgNames(root, {
              onDirectory: (directory) => this.addWatchFile(directory),
              onFile: (file) => this.addWatchFile(file),
            })
          : undefined;
      const entries = new Map<string, string>();
      const deferred = new Map<string, string>();
      const watch = (file: string) => {
        if (devServer) devServer.watcher.add(file);
        else this.addWatchFile(file);
      };
      watchedDirectories.clear();
      watchedFiles.clear();
      // Custom SVGO configurations can run callbacks that inspect or change later files.
      const readBatchSize = !options.svgo || options.svgo === true ? 32 : 1;
      const visit = async (directory: string, base: string, ancestors = new Set<string>()) => {
        let files;
        let target;
        try {
          target = await realpath(directory);
          if (ancestors.has(target)) return;
          files = await readdir(directory, { withFileTypes: true });
        } catch (cause) {
          if (cause instanceof Error && "code" in cause && cause.code === "ENOENT") return;
          throw cause;
        }
        const nextAncestors = new Set(ancestors).add(target);
        watchedDirectories.add(target);
        watch(target);
        const batch: { path: string; name: string; destination: Map<string, string> }[] = [];
        const registerBatch = async () => {
          const sources = await Promise.allSettled(batch.map(({ path }) => readFile(path, "utf8")));
          for (const [index, source] of sources.entries()) {
            const { name, destination } = batch[index]!;
            if (source.status === "rejected") throw source.reason;
            const markup = options.svgo ? await optimizeSvg(source.value, name) : source.value;
            destination.set(name, markup);
          }
          batch.length = 0;
        };
        for (const file of files.sort((a, b) => a.name.localeCompare(b.name))) {
          const path = resolve(directory, file.name);
          let info;
          try {
            info = file.isSymbolicLink() ? await stat(path) : file;
          } catch (cause) {
            if (cause instanceof Error && "code" in cause && cause.code === "ENOENT") continue;
            throw cause;
          }
          if (info.isDirectory()) {
            if (batch.length) await registerBatch();
            await visit(path, base, nextAncestors);
          } else if (info.isFile() && file.name.endsWith(".svg")) {
            const name = relative(base, path).split(sep).join("/").slice(0, -4);
            watch(path);
            const realFile = file.isSymbolicLink()
              ? await realpath(path)
              : resolve(target, file.name);
            watchedFiles.add(realFile);
            if (realFile !== path) watch(realFile);
            if (!entries.has(name) && !deferred.has(name)) {
              const destination =
                usedNames && !usedNames.has(name.trim().replace(/\.svg$/i, ""))
                  ? deferred
                  : entries;
              batch.push({ path, name, destination });
              if (batch.length === readBatchSize) await registerBatch();
            }
          }
        }
        if (batch.length) await registerBatch();
      };
      for (const dir of dirs) {
        const base = resolve(root, dir);
        await visit(base, base);
      }
      const precompile =
        precompileMode && loadingCompiler
          ? { mode: precompileMode, compiler: await loadingCompiler }
          : undefined;
      let appended = emitRegistration(entries, precompile);
      if (deferred.size > 0) {
        const register =
          options.precompiled === "tree" ? "registerLocalSvgTrees" : "registerLocalSvgs";
        const source = `import { ${register} } from ${JSON.stringify(path)};
export default function register() {
  ${emitRegistration(deferred, precompile)}
}`;
        const moduleId = deferredRegistryPrefix + createHash("sha256").update(source).digest("hex");
        const previous = deferredRegistryByPath.get(path);
        if (previous) deferredRegistries.delete(previous);
        deferredRegistryByPath.set(path, moduleId);
        deferredRegistries.set(moduleId, source);
        appended += `\nregisterDeferredLocalSvgs(${JSON.stringify([...deferred.keys()])}, () => import(${JSON.stringify(moduleId)}).then(({ default: register }) => register()));\n`;
      }

      if (catalogOptions) {
        const emit = (message: string) => this.warn(message);
        const outcome = await ensureOutcome(false, watch);
        // Let the watcher compare against the previous registration even if a transform runs first.
        lastRegistration ??= registration(outcome);
        emitCatalogReport(outcome, emit);
        syncCatalogTypes();
        if (catalogStrict && outcome.typos.length > 0) throw strictError(outcome);
        if (outcome.resolved.size > 0) {
          const catalogEntries = new Map<string, string>();
          for (const [name, markup] of outcome.resolved) {
            if (deferred.has(name)) continue;
            catalogEntries.set(name, await optimizeSvg(markup, name));
          }
          const tallies = new Map<string, number>();
          for (const name of catalogEntries.keys()) {
            const collection = collectionOf(name);
            tallies.set(collection, (tallies.get(collection) ?? 0) + 1);
          }
          const totals = [...tallies.entries()]
            .sort()
            .map(([collection, count]) => `${collection}: ${count}`)
            .join(", ");
          announce(
            `${pluginPrefix} auto-registered ${catalogEntries.size} catalog icon${catalogEntries.size === 1 ? "" : "s"} from ${outcome.files} source file${outcome.files === 1 ? "" : "s"} (${totals})`,
          );
          appended += emitRegistration(catalogEntries, precompile);
        }
      }

      if (isDevRegistry) {
        return {
          code: `export default function register(registerLocalSvgs, registerLocalSvgTrees) {${appended}}\n`,
          map: null,
        };
      }
      return { code: code + appended, map: null };
    },
  };
};

export const localSvgs = svgPlugin;

export default svgPlugin;
