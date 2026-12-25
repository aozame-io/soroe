/** A `matchMedia` that answers for the emulated conditions, and tells its listeners when they change. */
type Match = (query: string) => MediaQueryList;
type Emulate = (query: string) => string;
type ChangeListener = (event: MediaQueryListEvent) => unknown;
type Handler = EventListenerOrEventListenerObject | null;

export type EmulatedMatchMedia = {
  matchMedia: Match;
  /** The conditions changed: lists whose answer is different now fire `change`. */
  update: () => void;
};

export function emulatedMatchMedia(real: Match, emulate: Emulate): EmulatedMatchMedia {
  /** Lists with listeners. Others answer when asked, and can be garbage collected. */
  const live = new Set<EmulatedList>();

  class EmulatedList extends EventTarget implements MediaQueryList {
    readonly media: string;
    private readonly handlers = new Set<Handler>();
    private handler: ChangeListener | null = null;
    private source: MediaQueryList | undefined;
    private last = false;

    constructor(query: string) {
      super();
      this.media = real(query).media;
    }

    get matches(): boolean {
      return real(emulate(this.media)).matches;
    }

    get onchange(): ChangeListener | null {
      return this.handler;
    }

    set onchange(handler: ChangeListener | null) {
      this.handler = handler;
      this.watch();
    }

    override addEventListener(
      type: string,
      handler: Handler,
      options?: AddEventListenerOptions | boolean,
    ): void {
      super.addEventListener(type, handler, options);
      this.handlers.add(handler);
      this.watch();
    }

    override removeEventListener(
      type: string,
      handler: Handler,
      options?: EventListenerOptions | boolean,
    ): void {
      super.removeEventListener(type, handler, options);
      this.handlers.delete(handler);
      this.watch();
    }

    addListener(handler: MediaQueryList['onchange']): void {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- change で届くのは MediaQueryListEvent だけ
      this.addEventListener('change', handler as Handler);
    }

    removeListener(handler: MediaQueryList['onchange']): void {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- change で届くのは MediaQueryListEvent だけ
      this.removeEventListener('change', handler as Handler);
    }

    /** Follows the real list of the query as it is emulated now (it still changes with the window). */
    connect(): void {
      this.source?.removeEventListener('change', this.check);
      this.source = real(emulate(this.media));
      this.source.addEventListener('change', this.check);
    }

    readonly check = (): void => {
      const { matches, media } = this;
      if (matches === this.last) return;
      this.last = matches;
      const event = new MediaQueryListEvent('change', { matches, media });
      this.handler?.(event);
      this.dispatchEvent(event);
    };

    private watch(): void {
      const wanted = this.handlers.size > 0 || this.handler !== null;
      if (wanted === live.has(this)) return;
      if (wanted) {
        live.add(this);
        this.last = this.matches;
        this.connect();
      } else {
        live.delete(this);
        this.source?.removeEventListener('change', this.check);
      }
    }
  }

  return {
    matchMedia: (query) => new EmulatedList(query),
    update: () => {
      live.forEach((list) => {
        list.connect();
        list.check();
      });
    },
  };
}
