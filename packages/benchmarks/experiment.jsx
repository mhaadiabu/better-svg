import * as React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { flushSync } from "react-dom";
import { createStaticSvg } from "./static-runtime.tsx";
import { buildStaticReactChildren } from "./static-codegen.mjs";
const summarize = (samples) => ({
  samples,
  median: [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)],
});
const stage = document.getElementById("stage");
window.runExperiment = () => {
  const results = [];
  for (const paths of [1, 24, 100]) {
    const nodes = Array.from({ length: paths }, (_, i) => ({
      tag: "path",
      attrs: [{ name: "d", value: `M${i} 0h10v10z` }],
      children: [],
    }));
    const ast = { tag: "svg", attrs: [], children: nodes };
    const packed = [
      "svg",
      [["viewBox", "0 0 100 100"]],
      nodes.map((node) => [node.tag, node.attrs.map(({ name, value }) => [name, value])]),
    ];
    const children = new Function("createElement", `return ${buildStaticReactChildren(ast)}`)(
      React.createElement,
    );
    const variants = {
      markup: createStaticSvg(packed),
      elements: createStaticSvg(packed, children),
    };
    for (const instances of [1, 24, 100]) {
      for (const variant of ["markup", "elements"]) {
        const Icon = variants[variant];
        const treeFor = (opacity) =>
          React.createElement(
            React.Fragment,
            null,
            ...Array.from({ length: instances }, (_, key) =>
              React.createElement(Icon, { key, width: 24, opacity, "aria-label": "Artwork" }),
            ),
          );
        const tree = treeFor(1);
        const samples = { mount: [], update: [], hydration: [] };
        const errors = [];
        for (let repetition = 0; repetition < 20; repetition++) {
          const root = createRoot(stage);
          let start = performance.now();
          flushSync(() => root.render(tree));
          const mount = performance.now() - start;
          start = performance.now();
          flushSync(() => root.render(treeFor(0.5)));
          const update = performance.now() - start;
          flushSync(() => root.unmount());
          stage.innerHTML = renderToString(tree);
          start = performance.now();
          let hydrated;
          flushSync(() => {
            hydrated = hydrateRoot(stage, tree, {
              onRecoverableError: (error) => errors.push(String(error)),
            });
          });
          const hydration = performance.now() - start;
          if (stage.querySelectorAll("path").length !== paths * instances)
            throw new Error("Missing paths");
          flushSync(() => hydrated.unmount());
          if (repetition >= 5) {
            samples.mount.push(mount);
            samples.update.push(update);
            samples.hydration.push(hydration);
          }
        }
        results.push({
          paths,
          instances,
          variant,
          errors,
          ...Object.fromEntries(
            Object.entries(samples).map(([key, values]) => [key, summarize(values)]),
          ),
        });
      }
    }
  }
  return results;
};
