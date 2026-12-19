import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { execFileSync } from "node:child_process";
import { writeFile, unlink, readFile, readdir } from "node:fs/promises";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const original = "../svg/src/core/.benchmark-ast-previous.ts";
await writeFile(original, execFileSync("git", ["show", "5a945cf:packages/svg/src/core/ast.ts"]), {
  flag: "wx",
});
const originalPresentation = "../svg/src/core/.benchmark-presentation-previous.ts";
await writeFile(
  originalPresentation,
  execFileSync("git", ["show", "5a945cf:packages/svg/src/core/presentation.ts"]),
  { flag: "wx" },
);
const server = await createServer({ configFile: false, server: { middlewareMode: true } });
try {
  const { parseXmlSvg } = await server.ssrLoadModule("../svg/src/core/xml.ts");
  const current = await server.ssrLoadModule("../svg/src/core/ast.ts");
  const previous = await server.ssrLoadModule(original);
  const oldPresentation = await server.ssrLoadModule(originalPresentation);
  const newPresentation = await server.ssrLoadModule("../svg/src/core/presentation.ts");
  const { scopeParsedSvgIds } = await server.ssrLoadModule("../svg/src/core/ids.ts");
  const parsed = parseXmlSvg(
    '<svg><defs><linearGradient id="paint"><stop stop-color="red"/></linearGradient></defs><g fill="url(#paint)">' +
      Array.from({ length: 1000 }, (_, i) => `<path d="M${i} 0h10v10z"/>`).join("") +
      "</g></svg>",
    true,
  );
  const stable = new WeakSet();
  const visit = (node) => {
    stable.add(node);
    stable.add(node.children);
    node.children.forEach(visit);
  };
  visit(parsed.node);
  const scoped = Array.from({ length: 24 }, (_, i) => scopeParsedSvgIds(parsed, "probe-" + i));
  const counts = {};
  for (const [variant, module] of [
    ["previous", previous],
    ["candidate", current],
  ]) {
    const render = module.createSvgRenderer();
    const originalSet = WeakMap.prototype.set;
    const count = { stableWrites: 0, transientWrites: 0, stringBytesWritten: 0 };
    WeakMap.prototype.set = function (key, value) {
      if (typeof value === "string") {
        count[stable.has(key) ? "stableWrites" : "transientWrites"]++;
        count.stringBytesWritten += Buffer.byteLength(value);
      }
      return originalSet.call(this, key, value);
    };
    try {
      for (const content of scoped)
        for (let i = 0; i < content.node.children.length; i++) {
          const node = content.node.children[i];
          if (render(node, parsed.node.children[i]) !== current.renderNode(node))
            throw Error("Markup differs");
        }
    } finally {
      WeakMap.prototype.set = originalSet;
    }
    counts[variant] = count;
  }
  let fixtures = 0;
  for (const folder of ["fixtures", ".cache/better-raw/icons"])
    for (const name of await readdir(folder)) {
      if (!name.endsWith(".svg")) continue;
      const content = parseXmlSvg(await readFile(folder + "/" + name, "utf8"), false);
      const render = current.createSvgRenderer();
      for (let i = 0; i < 2; i++) {
        const scoped = scopeParsedSvgIds(content, "fixture-" + i);
        for (let j = 0; j < scoped.node.children.length; j++)
          if (
            render(scoped.node.children[j], content.node.children[j]) !==
            previous.renderNode(scoped.node.children[j])
          )
            throw Error("Fixture mismatch " + name);
      }
      fixtures++;
    }
  const shared = {
    tag: "g",
    attrs: [{ name: "id", value: "shared" }],
    children: [{ tag: "div", attrs: [], children: [] }],
  };
  const tree = {
    tag: "svg",
    attrs: [],
    children: [
      shared,
      { tag: "foreignObject", attrs: [{ name: "id", value: "foreign" }], children: [shared] },
    ],
  };
  const { inlineSvgFromNode } = await server.ssrLoadModule("../svg/src/core/sanitize.ts");
  const contextScoped = scopeParsedSvgIds(inlineSvgFromNode(tree), "context");
  const contextRender = current.createSvgRenderer();
  const contextual = contextScoped.node.children
    .map((child, index) => contextRender(child, tree.children[index]))
    .join("");
  if (contextual !== contextScoped.node.children.map(previous.renderNode).join(""))
    throw Error("Cached context mismatch");
  const presentationAllocations = {};
  for (const [variant, module] of [
    ["previous", oldPresentation],
    ["candidate", newPresentation],
  ]) {
    let constructors = 0;
    const NativeWeakMap = globalThis.WeakMap;
    globalThis.WeakMap = class extends NativeWeakMap {
      constructor(iterable) {
        super(iterable);
        constructors++;
      }
    };
    try {
      for (let i = 0; i < 1000; i++) module.createSvgPresentation()(parsed, {});
    } finally {
      globalThis.WeakMap = NativeWeakMap;
    }
    presentationAllocations[variant] = constructors;
  }
  await writeFile(
    process.env.SVG_CACHE_WORK_OUTPUT ?? ".cache/cache-work.json",
    JSON.stringify(
      {
        instances: 24,
        pathsPerInstance: 1000,
        counts,
        presentationAllocations,
        scopedFixtureEquivalence: fixtures,
        sharedHtmlSvgContext: true,
      },
      null,
      2,
    ),
  );
  console.log(counts, presentationAllocations, fixtures);
} finally {
  await server.close();
  await unlink(original);
  await unlink(originalPresentation);
}
