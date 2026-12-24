/**
 * The picture of the model: it opens the file, keeps the camera and paints when something changed. A
 * model that stands still costs nothing. It knows no framework; `modelViewer.tsx` draws what is around it.
 */
import { ModelError, type ModelPoint, type ModelScene } from './engine';
import { upOf } from './format';
import { watchHands } from './hands';
import { loadModel } from './load';
import { between, isSame, moved, nearer, possible, turned, VIEWS, type Camera } from './orbit';
import { createPins } from './pins';
import type { Stage, StageOptions, StageState } from './stageTypes';

export type { Pressed, Stage, StageOptions, StageState } from './stageTypes';

/** Degrees for a pixel. */
const TURNING = 0.5;
/** More pixels than this for a CSS pixel cost much and show little. */
const SHARPEST = 2;
/** Two presses within this time are one double press, in ms. */
const TWICE = 600;

/** How long a glide takes: a token of Soroe UI, which is 0 for those who asked for less motion. */
function glideMs(box: Element): number {
  const value = getComputedStyle(box).getPropertyValue('--soroe-motion-slow').trim();
  const amount = Number.parseFloat(value);
  if (Number.isNaN(amount)) return 0;
  return value.endsWith('ms') ? amount : amount * 1000;
}

const slowing = (part: number): number => 1 - (1 - part) ** 3;

export function createStage(box: HTMLElement, options: StageOptions): Stage {
  let state: StageState = {
    status: 'loading',
    error: undefined,
    info: undefined,
    camera: possible(options.camera ?? VIEWS.corner),
    playing: undefined,
    isAlive: undefined,
  };
  let scene: ModelScene | undefined;
  let canvas: HTMLCanvasElement | undefined;
  let opening = new AbortController();
  /** The camera of the last picture, and the one it is on its way to. */
  let [now, aim] = [state.camera, state.camera];
  let glide: { from: Camera; start: number; length: number } | undefined;
  let hasLines = false;
  /** How far each movement is, in seconds. */
  let [played, lastTime] = [0, 0];
  let playedName: string | undefined;
  let frame: number | undefined;
  /** Whether the picture is in sight on the page: what moves beside it would only use the battery. */
  let isSeen = true;
  const pins = createPins();
  /** When a press was taken for something else: a second one right after it belongs to it. */
  let takenAt = -Infinity;

  const tell = (next: Partial<StageState>): void => {
    state = { ...state, ...next };
    options.onState(state);
  };
  const rest = (): void => {
    if (!isSame(state.camera, aim)) tell({ camera: aim });
  };

  function paint(time: number): void {
    frame = undefined;
    if (scene === undefined) return;
    if (glide !== undefined) {
      const part = Math.min(1, Math.max(0, time - glide.start) / glide.length);
      now = between(glide.from, aim, slowing(part));
      if (part === 1) {
        glide = undefined;
        rest();
      }
    }
    const passed = Math.max(0, time - lastTime) / 1000;
    if (state.playing !== undefined) {
      played += passed;
      scene.pose(state.playing, played);
    }
    if (state.isAlive === true) scene.live?.(passed);
    lastTime = time;
    const [width, height] = [box.clientWidth, box.clientHeight];
    if (width > 0 && height > 0) {
      scene.draw(now, {
        width,
        height,
        pixelRatio: Math.min(SHARPEST, globalThis.devicePixelRatio || 1),
      });
      pins.follow(scene);
    }
    const isMoving = state.playing !== undefined || state.isAlive === true;
    if (glide !== undefined || (isMoving && isSeen)) ask();
  }
  function ask(): void {
    frame ??= requestAnimationFrame(paint);
  }

  /** At once: what a hand does. */
  const put = (camera: Camera): void => {
    glide = undefined;
    [now, aim] = [camera, camera];
    ask();
  };
  /** With a glide: what a key or a button does. */
  const goTo = (camera: Camera): void => {
    aim = possible(camera);
    const length = scene === undefined ? 0 : glideMs(box);
    if (length === 0) {
      put(aim);
      rest();
      return;
    }
    glide = { from: now, start: performance.now(), length };
    ask();
  };

  const lookAt = (point: ModelPoint): void => {
    if (scene !== undefined) goTo({ ...aim, target: scene.targetOf(point) });
  };
  const press = (left: number, top: number): void => {
    const point = scene?.pointAt(left, top);
    if (point !== undefined && options.onPress({ point, camera: now })) takenAt = performance.now();
  };

  const shut = (): void => {
    opening.abort();
    pins.stop();
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    scene?.close();
    scene = undefined;
    // A canvas that gave its 3D back cannot have it again: each file gets its own
    canvas?.remove();
    canvas = undefined;
  };

  async function open(): Promise<void> {
    shut();
    opening = new AbortController();
    const { signal } = opening;
    tell({
      status: 'loading',
      error: undefined,
      info: undefined,
      playing: undefined,
      isAlive: undefined,
    });
    const own = document.createElement('canvas');
    // What it shows is said by the box around it
    own.setAttribute('aria-hidden', 'true');
    own.addEventListener('webglcontextrestored', ask);
    // Asked anew each time: the signal changes while the file is read
    const isStopped = (): boolean => signal.aborted;
    canvas = own;
    box.append(own);
    try {
      const file = await loadModel(options.source, signal);
      if (isStopped()) return;
      const made = await options.engine.open(own, file, {
        vrm: options.vrm,
        up: options.up ?? upOf(file.format),
        assets:
          options.assets === undefined ? undefined : new URL(options.assets, document.baseURI).href,
      });
      if (isStopped()) {
        made.close();
        return;
      }
      scene = made;
      made.setLines(hasLines);
      // People are looked in the face, unless the app or the reader wanted another side
      if (
        options.camera === undefined &&
        made.info.avatar !== undefined &&
        isSame(aim, VIEWS.corner)
      )
        [now, aim] = [VIEWS.front, VIEWS.front];
      lastTime = performance.now();
      tell({
        status: 'ready',
        info: made.info,
        camera: aim,
        // Not for those who asked for less motion, until they press the button
        isAlive: made.live === undefined ? undefined : glideMs(box) > 0,
      });
      ask();
      options.onLoad(made.info);
    } catch (error) {
      if (signal.aborted) return;
      const known = error instanceof ModelError ? error : new ModelError('unknown', error);
      tell({ status: 'error', error: known.kind });
      options.onError(known);
    }
  }

  const stopHands = watchHands(box, {
    onTurn: ({ x, y }) => {
      put(turned(now, -x * TURNING, y * TURNING));
    },
    onMove: (by) => {
      put(moved(now, by, { width: box.clientWidth, height: box.clientHeight }));
    },
    onZoom: (factor) => {
      put(nearer(now, factor));
    },
    onPick: ({ x, y }) => {
      if (performance.now() - takenAt < TWICE) return;
      const point = scene?.pointAt(x, y);
      if (point !== undefined) lookAt(point);
    },
    onPress: ({ x, y }) => {
      press(x, y);
    },
    onRest: rest,
  });
  const sizes = new ResizeObserver(ask);
  sizes.observe(box);
  const sight = new IntersectionObserver((entries) => {
    isSeen = entries.at(-1)?.isIntersecting ?? true;
    if (!isSeen) return;
    lastTime = performance.now();
    ask();
  });
  sight.observe(box);
  void open();

  return {
    goTo,
    turn: (turn, tilt) => {
      goTo(turned(aim, turn, tilt));
    },
    move: (x, y) => {
      const { clientWidth: width, clientHeight: height } = box;
      goTo(moved(aim, { x: x * height, y: y * height }, { width, height }));
    },
    zoom: (factor) => {
      goTo(nearer(aim, factor));
    },
    lookAt,
    pressMiddle: () => {
      press(box.clientWidth / 2, box.clientHeight / 2);
    },
    isOnModel: (point) => scene?.isOnModel(point) ?? true,
    setPins(next) {
      // Without any there is nothing to paint for
      if (pins.set(next)) ask();
    },
    setLines(on) {
      hasLines = on;
      scene?.setLines(on);
      ask();
    },
    play(animation) {
      if (animation !== undefined && animation !== playedName) {
        played = 0;
        playedName = animation;
      }
      lastTime = performance.now();
      tell({ playing: animation });
      ask();
    },
    setAlive(on) {
      if (scene?.live === undefined) return;
      lastTime = performance.now();
      tell({ isAlive: on });
      ask();
    },
    express(name) {
      scene?.express?.(name);
      ask();
    },
    retry: () => {
      void open();
    },
    destroy() {
      stopHands();
      sizes.disconnect();
      sight.disconnect();
      shut();
    },
  };
}
