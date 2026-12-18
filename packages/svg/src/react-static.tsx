import * as React from "react";
import { renderNode } from "./core/ast.js";
import { scopeParsedSvgIds } from "./core/ids.js";
import { unpackSvgNode, type PackedSvgNode } from "./core/packed-svg.js";
import { inlineSvgFromNode, type ParsedInlineSvg } from "./core/sanitize.js";
import { useSvgArtwork, type SvgArtworkProps } from "./svg-artwork.js";

export type StaticSvgProps = SvgArtworkProps & {
  uniqueIds?: boolean;
  onSvgLoad?: (markup: string) => void;
};

export const createStaticSvg = (
  node: PackedSvgNode,
  { compiled, sprite }: { compiled?: Omit<ParsedInlineSvg, "node" | "ids">; sprite?: string } = {},
) => {
  let content: ReturnType<typeof inlineSvgFromNode> | { packed: PackedSvgNode } = { packed: node };
  const getContent = () => {
    if ("packed" in content) content = inlineSvgFromNode(unpackSvgNode(content.packed));
    return content;
  };
  let shared: ReturnType<typeof inlineSvgFromNode> | undefined;
  const getShared = () =>
    (shared ??= inlineSvgFromNode({
      ...getContent().node,
      children: [{ tag: "use", attrs: [{ name: "href", value: sprite! }], children: [] }],
    }));
  const initial: ParsedInlineSvg | undefined = compiled
    ? {
        ...compiled,
        get node() {
          return getContent().node;
        },
      }
    : undefined;
  let markup: string | undefined;
  const StaticSvg = React.forwardRef<SVGSVGElement, StaticSvgProps>(
    ({ uniqueIds = true, onSvgLoad, ...props }, ref) => {
      const prefix = `svg-${React.useId()}`;
      const useSprite = !!sprite && props.fill === undefined && props.stroke === undefined;
      const parsed = React.useMemo(() => {
        if (useSprite) return getShared();
        if (initial) return initial;
        const parsed = getContent();
        return uniqueIds ? scopeParsedSvgIds(parsed, prefix) : parsed;
      }, [prefix, uniqueIds, useSprite]);
      const onLoadRef = React.useRef(onSvgLoad);
      React.useEffect(() => {
        onLoadRef.current = onSvgLoad;
      });
      React.useEffect(() => {
        onLoadRef.current?.((markup ??= renderNode(getContent().node)));
      }, [uniqueIds]);
      return useSvgArtwork(parsed, props, ref, prefix);
    },
  );
  StaticSvg.displayName = "StaticSvg";
  return StaticSvg;
};
