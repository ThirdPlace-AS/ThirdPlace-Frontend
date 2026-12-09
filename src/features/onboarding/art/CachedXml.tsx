import { memo } from "react";
import { parse, SvgAst } from "react-native-svg";

// SvgXml parses its string on every mount. The onboarding draws the same scene
// twice during a step change (the page's and the world's copy) and builds the
// street per move, so parsed trees are kept here, the most recent first, and
// shared: an AST is plain React elements, safe to mount more than once.
type Ast = ReturnType<typeof parse>;
const MAX = 96;
const cache = new Map<string, Ast>();

export function parsedXml(xml: string): Ast {
  const hit = cache.get(xml);
  if (hit !== undefined) {
    cache.delete(xml);
    cache.set(xml, hit);
    return hit;
  }
  const ast = parse(xml);
  cache.set(xml, ast);
  if (cache.size > MAX) cache.delete(cache.keys().next().value!);
  return ast;
}

/** SvgXml with a shared parse: fills its box (width and height 100 %). */
export const CachedXml = memo(function CachedXml({ xml }: { xml: string }) {
  return (
    <SvgAst ast={parsedXml(xml)} override={{ width: "100%", height: "100%" }} />
  );
});
