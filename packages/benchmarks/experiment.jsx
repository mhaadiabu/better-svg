import * as React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { flushSync } from "react-dom";
import { createStaticSvg as createProductionSvg } from "../svg/src/react-static.tsx";
import { createStaticSvg } from "./static-runtime.tsx";
import { parseXmlSvg } from "../svg/src/core/xml.ts";
import { parseInlineSvg } from "../svg/src/core/sanitize.ts";
import { buildStaticReactChildren } from "./static-codegen.mjs";
const summarize = (samples) => ({
  samples,
  median: [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)],
});
const stage = document.getElementById("stage");
window.runExperiment = ({
  pathCounts = [1, 24, 100],
  instanceCounts = [1, 24, 100],
  selectedVariants = ["markup", "elements", "sprite"],
} = {}) => {
  const results = [];
  for (const paths of pathCounts) {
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
    const symbolId = `benchmark-symbol-${paths}`;
    let sprite = document.getElementById(symbolId);
    if (!sprite) {
      const host = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      host.setAttribute("width", "0");
      host.setAttribute("height", "0");
      host.setAttribute("aria-hidden", "true");
      host.innerHTML = `<defs><symbol id="${symbolId}" viewBox="0 0 100 100">${nodes.map((node) => `<path d="${node.attrs[0].value}"/>`).join("")}</symbol></defs>`;
      document.body.append(host);
    }
    const Sprite = (props) =>
      React.createElement(
        "svg",
        { ...props, viewBox: "0 0 100 100" },
        React.createElement("use", { href: `#${symbolId}` }),
      );
    const variants = {
      prerendered: createProductionSvg(packed, {
        attrs: { viewBox: "0 0 100 100" },
        innerHTML: nodes.map((node) => `<path d="${node.attrs[0].value}"/>`).join(""),
      }),
      sprite: Sprite,
      markup: createStaticSvg(packed),
      elements: createStaticSvg(packed, children),
    };
    for (const instances of instanceCounts) {
      for (const variant of selectedVariants) {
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
          if (
            variant === "sprite"
              ? stage.querySelectorAll("use").length !== instances
              : stage.querySelectorAll("path").length !== paths * instances
          )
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

window.runParserExperiment = () => {
  const results = [];
  for (const paths of [1, 24, 100, 1000]) {
    const markup = `<svg xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="paint"><stop stop-color="red"/></linearGradient></defs><g fill="url(#paint)">${Array.from({ length: paths }, (_, i) => `<path d="M${i} 0h10v10z"/>`).join("")}</g></svg>`;
    const native = parseInlineSvg(markup, true);
    const independent = parseXmlSvg(markup, true);
    if (JSON.stringify(native.node) !== JSON.stringify(independent.node))
      throw new Error("Parser output differs");
    for (const [variant, parse] of [
      ["DOMParser", parseInlineSvg],
      ["xmldom", parseXmlSvg],
    ]) {
      const samples = [];
      for (let repetition = 0; repetition < 130; repetition++) {
        const start = performance.now();
        parse(markup, true);
        const elapsed = performance.now() - start;
        if (repetition >= 30) samples.push(elapsed);
      }
      results.push({ paths, variant, ...summarize(samples) });
    }
  }
  return results;
};

window.runCompiledSemantics = async () => {
  const { buildPackedSvg, buildStaticSvgContent } = await import("../svg/src/vite/precompile.ts");
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" class="artwork" style="color: red" viewBox="0 0 24 24"><path fill="#112233" d="M0 0h10v10z"/></svg>';
  const packed = buildPackedSvg(source, "semantics");
  const compiled = buildStaticSvgContent(source, "semantics");
  if (buildStaticSvgContent('<svg><path id="shape"/></svg>', "ids") !== undefined)
    throw new Error("ID artwork must use fallback");
  const results = [];
  for (const Icon of [createProductionSvg(packed), createProductionSvg(packed, compiled)]) {
    const root = createRoot(stage);
    const ref = React.createRef();
    const loads = [];
    let clicks = 0;
    const props = {
      ref,
      width: 24,
      height: 24,
      onSvgLoad: (value) => loads.push(value),
      onClick: () => clicks++,
    };
    flushSync(() => root.render(React.createElement(Icon, props)));
    if (ref.current !== stage.firstChild) throw new Error("Ref mismatch");
    ref.current.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const plain = ref.current.outerHTML;
    flushSync(() =>
      root.render(
        React.createElement(Icon, {
          ...props,
          uniqueIds: false,
          title: "Artwork title",
          desc: "Artwork description",
          fill: "blue",
          stroke: "green",
          id: "caller",
          className: "caller",
          style: { opacity: 0.5 },
        }),
      ),
    );
    const svg = ref.current;
    for (const attribute of ["aria-labelledby", "aria-describedby"]) {
      const target = svg.getAttribute(attribute);
      if (!target || ![...svg.querySelectorAll("[id]")].some((node) => node.id === target))
        throw new Error("Broken accessible label");
    }
    let presented = svg.outerHTML;
    for (const [index, node] of [...svg.querySelectorAll("[id]")].entries())
      presented = presented.replaceAll(node.id, `label-${index}`);
    if (clicks !== 1 || loads.length !== 2 || loads.some((value) => value !== loads[0]))
      throw new Error("Callback mismatch");
    results.push({ plain, presented, loads, clicks, ref: true });
    flushSync(() => root.unmount());
  }
  if (JSON.stringify(results[0]) !== JSON.stringify(results[1]))
    throw new Error("Dynamic fallback semantics differ");
  return {
    matched: true,
    callbackCount: results[0].loads.length,
    ref: true,
    labels: true,
    colourStyleAndRootId: true,
  };
};
