import { renderNode, type SvgNode } from "../core/ast.js";
import { inlineSvgFromNode } from "../core/sanitize.js";
import { parseXmlNode } from "../core/xml.js";
import type { PrecompiledLocalSvg } from "../core/local.js";
import { packSvgNode } from "../core/packed-svg.js";

const parsePrecompiledSvg = (markup: string, name: string, sanitize: boolean) => {
  const node = parseXmlNode(markup, sanitize);
  if (!node) {
    throw new Error(`Precompile pass failed for "${name}": markup is not a valid SVG document.`);
  }
  return node;
};

export const buildPrecompiledSvg = (markup: string, name: string): PrecompiledLocalSvg => ({
  node: parsePrecompiledSvg(markup, name, true),
});

export const buildPackedSvg = (markup: string, name: string, sanitize = false) =>
  packSvgNode(parsePrecompiledSvg(markup, name, sanitize));

export const registrySvgTokens =
  "svg g path circle rect ellipse line polygon polyline xmlns viewBox width height d fill stroke stroke-linecap stroke-linejoin stroke-width cx cy r x y rx ry http://www.w3.org/2000/svg currentColor none round".split(
    " ",
  );

const registryTokenIds = new Map(registrySvgTokens.map((token, index) => [token, index]));

export const buildPackedRegistrySvg = (markup: string, name: string) =>
  packSvgNode(
    parsePrecompiledSvg(markup, name, false),
    (token) => registryTokenIds.get(token) ?? token,
  );

const buildSpriteSvg = (node: SvgNode) => {
  const tags = new Set([
    "svg",
    "g",
    "path",
    "rect",
    "circle",
    "ellipse",
    "line",
    "polygon",
    "polyline",
  ]);
  const eligible = (child: typeof node): boolean =>
    child.tag === "#text"
      ? !(child.text ?? "").trim()
      : tags.has(child.tag) &&
        child.attrs.every(
          (attr) =>
            !attr.name.includes(":") &&
            !["id", "class", "style"].includes(attr.name.toLowerCase()) &&
            !attr.name.startsWith("aria-") &&
            !attr.value.toLowerCase().includes("url(") &&
            !attr.name.toLowerCase().includes("href"),
        ) &&
        child.children.every(eligible);
  if (!eligible(node)) return;
  return `<svg xmlns="http://www.w3.org/2000/svg"><symbol id="artwork" overflow="visible">${node.children.map(renderNode).join("")}</symbol></svg>`;
};

export const buildStaticSvgArtifact = (
  markup: string,
  name: string,
  sprite = false,
  preRender = true,
) => {
  const node = parsePrecompiledSvg(markup, name, true);
  const packed = packSvgNode(node);
  const sheet = sprite ? buildSpriteSvg(node) : undefined;
  if (sheet || !preRender) return { node: packed, sheet };
  const hasIds = (child: typeof node): boolean =>
    child.attrs.some((attr) => attr.name.toLowerCase() === "id") || child.children.some(hasIds);
  if (hasIds(node)) return { node: packed };
  const { attrs, className, style, styleText, innerHTML } = inlineSvgFromNode(node);
  return { node: packed, content: { attrs, className, style, styleText, innerHTML } };
};
