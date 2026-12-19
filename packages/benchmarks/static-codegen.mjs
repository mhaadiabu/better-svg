export const buildStaticReactChildren = (node) => {
  const tags = new Set(["g", "path", "circle", "rect", "ellipse", "line", "polygon", "polyline"]);
  const attributes = {
    d: "d",
    fill: "fill",
    stroke: "stroke",
    opacity: "opacity",
    transform: "transform",
    cx: "cx",
    cy: "cy",
    r: "r",
    x: "x",
    y: "y",
    rx: "rx",
    ry: "ry",
    width: "width",
    height: "height",
    points: "points",
    x1: "x1",
    x2: "x2",
    y1: "y1",
    y2: "y2",
    "fill-rule": "fillRule",
    "clip-rule": "clipRule",
    "stroke-width": "strokeWidth",
    "stroke-linecap": "strokeLinecap",
    "stroke-linejoin": "strokeLinejoin",
  };
  const generate = (child, key) => {
    if (!tags.has(child.tag)) return;
    const props = { key };
    for (const { name, value } of child.attrs) {
      const property = attributes[name];
      if (!property || value.includes("#") || value.includes("url(")) return;
      props[property] = value;
    }
    const children = child.children.map(generate);
    if (children.some((child) => child === undefined)) return;
    return `createElement(${JSON.stringify(child.tag)},${JSON.stringify(props)}${children.length ? `,${children.join(",")}` : ""})`;
  };
  const children = node.children.map(generate);
  if (children.some((child) => child === undefined)) return;
  return `[${children.join(",")}]`;
};
