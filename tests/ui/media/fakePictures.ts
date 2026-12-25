/**
 * Pictures for the tests of cutting them: happy-dom reads no file and has no canvas. Call
 * `setupDom()` first, then `fakePictures()` in `beforeEach` and its `restore` in `afterEach`.
 */

type Write = { type: string; quality: number | undefined; width: number; height: number };

export type FakePictures = {
  /** A file that the browser can show, of this size in pixels. */
  file: (name: string, type: string, width: number, height: number) => File;
  /** A picture at an address. */
  at: (address: string, width: number, height: number) => void;
  /** What was done to any canvas, in order: `['drawImage', 0, 0]`. */
  calls: unknown[][];
  /** The files that were written. */
  writes: Write[];
  /** The formats this browser writes. The others come out as PNG. */
  canWrite: Set<string>;
  /** The size of a file that was made in the page, as a photo from the camera. Without it such a file does not open. */
  madeHere: { width: number; height: number } | undefined;
  /** While true, pictures that are asked for do not arrive. `arrive()` lets them. */
  isHeld: boolean;
  arrive: () => void;
  /** `toBlob` gives nothing, as for a canvas that holds a picture of another site. */
  writesNothing: boolean;
  /** The addresses that were made for files, and those that were given back. */
  made: string[];
  revoked: string[];
  /** The pictures that were asked for with `crossOrigin`. */
  asked: { address: string; crossOrigin: string | null }[];
  restore: () => void;
};

type Size = { width: number; height: number };

export function fakePictures(): FakePictures {
  const sizes = new Map<string, Size>();
  const ofFile = new WeakMap<Blob, Size>();
  const waiting: (() => void)[] = [];
  const fakes: FakePictures = {
    file: (name, type, width, height) => {
      const file = new File(['x'], name, { type });
      ofFile.set(file, { width, height });
      return file;
    },
    at: (address, width, height) => {
      sizes.set(address, { width, height });
    },
    calls: [],
    writes: [],
    canWrite: new Set(['image/png', 'image/jpeg', 'image/webp']),
    madeHere: undefined,
    isHeld: false,
    arrive: () => {
      fakes.isHeld = false;
      waiting.splice(0).forEach((tell) => {
        tell();
      });
    },
    writesNothing: false,
    made: [],
    revoked: [],
    asked: [],
    restore: () => undefined,
  };

  class FakeImage extends EventTarget {
    naturalWidth = 0;
    naturalHeight = 0;
    crossOrigin: string | null = null;
    decoding = 'auto';
    #src = '';
    get src(): string {
      return this.#src;
    }
    set src(address: string) {
      this.#src = address;
      if (address === '') return;
      fakes.asked.push({ address, crossOrigin: this.crossOrigin });
      const tell = (): void => {
        const size = sizes.get(address);
        this.naturalWidth = size?.width ?? 0;
        this.naturalHeight = size?.height ?? 0;
        this.dispatchEvent(new Event(size === undefined ? 'error' : 'load'));
      };
      if (fakes.isHeld) waiting.push(tell);
      else queueMicrotask(tell);
    }
  }

  const context = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (kept, name) =>
        typeof name === 'string' && /^(?:setTransform|clearRect|fillRect|drawImage)$/u.test(name)
          ? (...args: unknown[]): void => {
              fakes.calls.push([
                name,
                ...args.map((arg) =>
                  arg instanceof FakeImage ? 'IMG' : arg instanceof Element ? arg.tagName : arg,
                ),
              ]);
            }
          : (Reflect.get(kept, name) as unknown),
      set: (kept, name, value) => {
        if (name === 'fillStyle') fakes.calls.push(['fillStyle', value]);
        return Reflect.set(kept, name, value);
      },
    },
  );

  const was = {
    Image: globalThis.Image,
    create: URL.createObjectURL.bind(URL),
    revoke: URL.revokeObjectURL.bind(URL),
    getContext: Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'getContext'),
    toBlob: Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'toBlob'),
  };
  Object.assign(globalThis, { Image: FakeImage });
  URL.createObjectURL = (blob: Blob): string => {
    const address = `blob:fake/${String(fakes.made.length)}`;
    fakes.made.push(address);
    const size = ofFile.get(blob) ?? (blob instanceof File ? undefined : fakes.madeHere);
    if (size !== undefined) sizes.set(address, size);
    return address;
  };
  URL.revokeObjectURL = (address: string): void => {
    fakes.revoked.push(address);
  };
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: () => context,
  });
  Object.defineProperty(HTMLCanvasElement.prototype, 'toBlob', {
    configurable: true,
    value(
      this: HTMLCanvasElement,
      tell: (blob: Blob | null) => void,
      type: string,
      quality?: number,
    ) {
      fakes.writes.push({ type, quality, width: this.width, height: this.height });
      const written = fakes.canWrite.has(type) ? type : 'image/png';
      tell(fakes.writesNothing ? null : new Blob(['picture'], { type: written }));
    },
  });
  fakes.restore = () => {
    Object.assign(globalThis, { Image: was.Image });
    URL.createObjectURL = was.create;
    URL.revokeObjectURL = was.revoke;
    (['getContext', 'toBlob'] as const).forEach((name) => {
      const own = was[name];
      if (own === undefined) Reflect.deleteProperty(HTMLCanvasElement.prototype, name);
      else Object.defineProperty(HTMLCanvasElement.prototype, name, own);
    });
  };
  return fakes;
}
