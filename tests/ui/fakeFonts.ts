/** The fonts of a page, which happy-dom does not have. */

/** Puts them there. `onPage` keeps the names of those in use; with `refuses`, no font can be drawn. */
export function fakeFonts(options: { onPage: Set<string>; refuses: () => boolean }): void {
  const { onPage, refuses } = options;
  class FakeFace {
    readonly family: string;
    constructor(family: string) {
      this.family = family;
    }
    load(): Promise<this> {
      return refuses() ? Promise.reject(new SyntaxError('not drawn')) : Promise.resolve(this);
    }
  }
  Object.defineProperty(globalThis, 'FontFace', { value: FakeFace, configurable: true });
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: {
      add: ({ family }: FakeFace) => onPage.add(family),
      delete: ({ family }: FakeFace) => onPage.delete(family),
    },
  });
}
