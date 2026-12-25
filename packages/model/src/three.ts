/** The engine that reads and draws with three.js, which the app installs. It is fetched with the first model. */
import type { BufferGeometry, Material, Object3D, Scene, Vector3, WebGLRenderer } from 'three';

import {
  ModelError,
  type ModelEngine,
  type ModelInfo,
  type ModelPoint,
  type ModelScene,
} from './engine';
import { within } from './limits';
import { axesOf, FIELD, reach, type Camera } from './orbit';
import { loadInto, type Three } from './threeLoaders';

/** A place on the model counts as seen while nothing is this much nearer, in halves of the diagonal. */
const BEFORE = 0.01;
/** A place this near the surface is on it: a hundredth of the diagonal. */
const AROUND = 0.02;
const WAYS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
] as const;

/** What comes back from the floor, where no room is made. */
const FLOOR = 0xbc_bc_bc;

/** What a part looks like. `any` comes from three.js, whose types leave the kind of a part open. */
const isMaterial = (value: unknown): value is Material =>
  typeof value === 'object' && value !== null && 'isMaterial' in value;
const materialsOf = (part: Object3D): Material[] =>
  'material' in part ? [part.material].flat().filter(isMaterial) : [];

const canDispose = (value: unknown): value is { dispose: () => void } =>
  typeof value === 'object' &&
  value !== null &&
  'dispose' in value &&
  typeof value.dispose === 'function';

/** Gives back what a model holds on the graphics card. */
function release(object: Object3D): void {
  object.traverse((part) => {
    if ('geometry' in part && canDispose(part.geometry)) part.geometry.dispose();
    materialsOf(part).forEach((material) => {
      // Its textures
      Object.values(material).forEach((value) => {
        if (canDispose(value)) value.dispose();
      });
      material.dispose();
    });
  });
}

type Counted = { triangles: number; points: number; parts: number };

function count(three: Three, object: Object3D): Counted {
  let [triangles, points, parts] = [0, 0, 0];
  object.traverse((part) => {
    if (!('geometry' in part) || !(part.geometry instanceof three.BufferGeometry)) return;
    // oxlint-disable-next-line typescript/no-unsafe-assignment -- three.js leaves its shape open
    const geometry: BufferGeometry = part.geometry;
    const { index } = geometry;
    const corners = geometry.hasAttribute('position') ? geometry.getAttribute('position').count : 0;
    points += corners;
    // One with several materials is drawn once for each
    parts += Math.max(1, geometry.groups.length);
    if (part instanceof three.Mesh) triangles += Math.floor((index?.count ?? corners) / 3);
  });
  return { triangles, points, parts };
}

/** Whether what is around it shows in it, as in metal or in lacquer. */
const isShiny = (material: Material): boolean =>
  'metalness' in material &&
  'roughness' in material &&
  (Number(material.metalness) > 0 || Number(material.roughness) < 0.4);

/**
 * Light from all around, as in a bright room. Only what shines needs the room itself: without a
 * graphics card it takes more than a second to make, and the page stands still.
 */
async function light(three: Three, renderer: WebGLRenderer, scene: Scene): Promise<() => void> {
  const sun = new three.DirectionalLight(0xff_ff_ff, 1);
  sun.position.set(1, 2, 1.5);
  scene.add(sun);
  const materials: Material[] = [];
  scene.traverse((part) => {
    materials.push(...materialsOf(part));
  });
  if (!materials.some(isShiny)) {
    // The front and the top get their own color, and each side another shade
    scene.add(new three.HemisphereLight(0xff_ff_ff, FLOOR, 2.4));
    sun.position.set(1, 1.5, 2);
    sun.intensity = 1.7;
    return () => undefined;
  }
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const maker = new three.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const made = maker.fromScene(room, 0.04);
  room.dispose();
  maker.dispose();
  scene.environment = made.texture;
  // Together they show a white wall as white, and no brighter: the colors stay those of the file
  scene.environmentIntensity = 0.65;
  return () => {
    made.dispose();
  };
}

/** A name for each: a file may leave them out, or give the same one twice. */
function namesOf(animations: readonly { name: string }[]): string[] {
  const names = new Set<string>();
  animations.forEach(({ name }, at) => {
    const own = name === '' ? String(at + 1) : name;
    names.add(names.has(own) ? `${own} (${String(at + 1)})` : own);
  });
  return [...names];
}

const plain = ({ x, y, z }: Vector3): ModelPoint => [x, y, z];

async function modules(): Promise<Three> {
  try {
    return await import('three');
  } catch (error) {
    throw new ModelError('engine', error);
  }
}

function rendererOn(three: Three, canvas: HTMLCanvasElement): WebGLRenderer {
  try {
    return new three.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (error) {
    // No WebGL: turned off, or a machine without it
    throw new ModelError('engine', error);
  }
}

export const threeEngine: ModelEngine = {
  async open(canvas, file, options): Promise<ModelScene> {
    const three = await modules();
    const loaded = await loadInto(three, file, options).catch((error: unknown) => {
      throw error instanceof ModelError ? error : new ModelError('invalid', error);
    });
    const { object, animations, avatar, living } = loaded;
    // The model keeps the numbers of its file; what turns it upright is around it
    const upright = new three.Group();
    if (options.up === 'z') upright.rotation.x = -Math.PI / 2;
    upright.add(object);
    upright.updateMatrixWorld(true);
    const counted = count(three, object);
    try {
      within('corners', counted.triangles * 3);
      within('parts', counted.parts);
    } catch (error) {
      release(object);
      throw error;
    }
    // To the last corner; for a very large one, around the boxes of its parts
    const isExact = counted.points < 5_000_000;
    const box = new three.Box3().setFromObject(upright, isExact);
    if (box.isEmpty()) {
      release(object);
      throw new ModelError('invalid', 'There is nothing in the model');
    }
    const middle = box.getCenter(new three.Vector3());
    // Not 0 for a single point
    const radius = box.getSize(new three.Vector3()).length() / 2 || 1;

    const renderer = rendererOn(three, canvas);
    renderer.toneMapping = three.NeutralToneMapping;
    const scene = new three.Scene();
    scene.add(upright);
    const darken = await light(three, renderer, scene);
    const camera = new three.PerspectiveCamera(FIELD);
    const ray = new three.Raycaster();
    ray.params.Points.threshold = radius * 0.01;
    const mixer = new three.AnimationMixer(object);
    let playing = '';
    let size = { width: 1, height: 1 };

    const { x, y, z } = box.getSize(new three.Vector3());
    const info: ModelInfo = {
      format: file.format,
      triangles: counted.triangles,
      points: counted.points,
      size: options.up === 'z' ? [x, z, y] : [x, y, z],
      animations: namesOf(animations),
      avatar,
      expressions: living?.expressions,
    };
    const world = ([a, b, c]: Camera['target']): Vector3 =>
      new three.Vector3(a, b, c).multiplyScalar(radius).add(middle);

    return {
      info,
      draw(view, { width, height, pixelRatio }) {
        size = { width, height };
        const away = reach(view.distance, width / height) * radius;
        const { back, up } = axesOf(view);
        const target = world(view.target);
        camera.aspect = width / height;
        // Everything between the two is drawn: the model, wherever it was moved to
        camera.near = Math.max(away - radius * 2.5, away * 0.001);
        camera.far = away + radius * 2.5;
        camera.position
          .set(...back)
          .multiplyScalar(away)
          .add(target);
        camera.up.set(...up);
        camera.lookAt(target);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld(true);
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
        renderer.render(scene, camera);
      },
      pointAt(left, top) {
        ray.setFromCamera(
          new three.Vector2((left / size.width) * 2 - 1, 1 - (top / size.height) * 2),
          camera,
        );
        const [hit] = ray.intersectObject(upright, true);
        return hit === undefined ? undefined : plain(upright.worldToLocal(hit.point));
      },
      onScreen(point) {
        const place = upright.localToWorld(new three.Vector3(...point));
        const flat = place.clone().project(camera);
        return {
          left: ((flat.x + 1) / 2) * size.width,
          top: ((1 - flat.y) / 2) * size.height,
          isOutside: ![flat.x, flat.y, flat.z].every((value) => Math.abs(value) <= 1),
        };
      },
      isCovered(point) {
        const place = upright.localToWorld(new three.Vector3(...point));
        const from = camera.getWorldPosition(new three.Vector3());
        const away = place.distanceTo(from);
        ray.set(from, place.sub(from).normalize());
        const [hit] = ray.intersectObject(upright, true);
        return hit !== undefined && hit.distance < away - radius * BEFORE;
      },
      isOnModel(point) {
        if (animations.length > 0 || living !== undefined) return true;
        const place = upright.localToWorld(new three.Vector3(...point));
        const near = new three.Raycaster();
        near.params.Points.threshold = radius * AROUND;
        near.far = 2 * radius * AROUND;
        // A surface can lie along one of the ways, not along all three. From both ends, as it may have one side
        return WAYS.some((way) => {
          const to = new three.Vector3(...way);
          near.set(place.clone().addScaledVector(to, -radius * AROUND), to);
          return near.intersectObject(upright, true).length > 0;
        });
      },
      targetOf: (point) =>
        plain(
          upright
            .localToWorld(new three.Vector3(...point))
            .sub(middle)
            .divideScalar(radius),
        ),
      setLines(on) {
        object.traverse((part) => {
          materialsOf(part).forEach((material) => {
            if ('wireframe' in material) material.wireframe = on;
          });
        });
      },
      pose(animation, seconds) {
        const clip = animations[info.animations.indexOf(animation)];
        if (clip === undefined) return;
        if (playing !== animation) {
          mixer.stopAllAction();
          mixer.clipAction(clip).play();
          playing = animation;
        }
        mixer.setTime(clip.duration > 0 ? seconds % clip.duration : 0);
      },
      live: living?.live,
      express: living?.express,
      close() {
        mixer.stopAllAction();
        release(object);
        darken();
        renderer.dispose();
        // A page may have only a few of these, and the browser gives them back late by itself
        renderer.forceContextLoss();
      },
    };
  },
};
