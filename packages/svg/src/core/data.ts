import { decodeDataUrl } from "./url.js";
import { cacheDataMarkup, getCachedDataMarkup } from "./cache.js";

export const resolveDataSvg = (source: string, cache: boolean): string | null => {
  if (!/^data:image\/svg\+xml/i.test(source)) return null;
  const cached = cache ? getCachedDataMarkup(source) : undefined;
  if (cached !== undefined) return cached;
  const markup = decodeDataUrl(source);
  if (markup !== null && cache) cacheDataMarkup(source, markup);
  return markup;
};
