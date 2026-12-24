/** An engine that draws nothing: it notes what it is asked, and has a floor of 2 × 2 at y = 0 to press on. */
import { mock } from 'bun:test';

import type { ModelEngine, ModelError, ModelInfo, ModelScene } from '../src/engine';
import type { Camera } from '../src/orbit';

const INFO: ModelInfo = {
  format: 'glb',
  triangles: 1200,
  points: 640,
  size: [2, 0.5, 2],
  animations: [],
};

/** What a scene of a person has more. */
export const person = () => ({
  live: mock((_seconds: number) => undefined),
  express: mock((_name: string | undefined) => undefined),
});

export function fakeEngine(
  info: Partial<ModelInfo> = {},
  fails?: ModelError,
  more: Partial<ReturnType<typeof person>> = {},
) {
  const drawn: Camera[] = [];
  const scene = {
    info: { ...INFO, ...info },
    draw: mock((camera: Camera, _size: { width: number; height: number; pixelRatio: number }) => {
      drawn.push(camera);
    }),
    pointAt: mock((left: number, top: number) =>
      left < 100 ? undefined : ([left / 100, 0, top / 100] as const),
    ),
    onScreen: mock(([x, , z]: readonly [number, number, number]) => ({
      left: x * 100,
      top: z * 100,
      isOutside: x > 4,
    })),
    // Below the floor
    isCovered: mock(([, y]: readonly [number, number, number]) => y < 0),
    isOnModel: mock(([, y]: readonly [number, number, number]) => y <= 0),
    targetOf: ([x, y, z]: readonly [number, number, number]) => [x / 10, y / 10, z / 10] as const,
    setLines: mock((_on: boolean) => undefined),
    pose: mock((_animation: string, _seconds: number) => undefined),
    close: mock(() => undefined),
    ...more,
  } satisfies ModelScene;
  const open = mock((..._asked: Parameters<ModelEngine['open']>) =>
    fails === undefined ? Promise.resolve(scene) : Promise.reject(fails),
  );
  return { engine: { open }, open, scene, drawn };
}
