/** The three parts of css-tree the check uses. Its main entry adds the lexer, with 100 KB of syntax data. */
declare module 'css-tree/parser' {
  export type CssNode = {
    type: string;
    name?: string;
    unit?: string;
    property?: string;
    value?: CssNode | string;
    prelude?: CssNode | null;
    block?: CssNode | null;
    children?: CssList | null;
  };
  export type CssList = Iterable<CssNode>;
  type Options = { context?: string; onParseError?: () => void };
  export default function parse(source: string, options?: Options): CssNode;
}
declare module 'css-tree/walker' {
  import type { CssNode } from 'css-tree/parser';

  export default function walk(node: CssNode, visit: (node: CssNode) => void): void;
}
declare module 'css-tree/generator' {
  import type { CssNode } from 'css-tree/parser';

  export default function generate(node: CssNode): string;
}
