/** Opens a file with the loader of three.js for its format. Each is fetched when it is first needed. */
import type { AnimationClip, BufferGeometry, MeshStandardMaterial, Object3D } from 'three';

import { avatarOf, type ModelAvatar } from './avatar';
import { ModelError, type ModelFile, type ModelOpenOptions } from './engine';
import { binaryStl } from './format';
import { gltfOf, isBeside, needs, partsOf, uses } from './gltf';
import { checkGltf } from './gltfWork';
import { checkPly, stlCorners } from './texts';
import { bringToLife, teach, type Living } from './vrm';

// oxlint-disable-next-line typescript/consistent-type-imports -- the module as `import()` gives it
export type Three = typeof import('three');
export type Loaded = {
  object: Object3D;
  animations: readonly AnimationClip[];
  avatar?: ModelAvatar | undefined;
  living?: Living | undefined;
};

/** The gray of a model without colors, which stands out from a light and from a dark page. */
const GRAY = 0x9a_a3_b2;

const colorsOf = (geometry: BufferGeometry): { color: number; vertexColors: boolean } =>
  geometry.hasAttribute('color')
    ? { color: 0xff_ff_ff, vertexColors: true }
    : { color: GRAY, vertexColors: false };

const surfaceOf = (three: Three, geometry: BufferGeometry): MeshStandardMaterial =>
  new three.MeshStandardMaterial({
    ...colorsOf(geometry),
    // Scans and prints often have a side turned inside out
    side: three.DoubleSide,
    roughness: 0.7,
  });

/** A surface, or the points of a cloud, in the colors of the file where it has any. */
function shapeOf(three: Three, geometry: BufferGeometry, isCloud: boolean): Object3D {
  if (isCloud)
    return new three.Points(
      geometry,
      new three.PointsMaterial({ ...colorsOf(geometry), size: 2, sizeAttenuation: false }),
    );
  if (!geometry.hasAttribute('normal')) geometry.computeVertexNormals();
  return new three.Mesh(geometry, surfaceOf(three, geometry));
}

/** What an app hands over to bring people to life. */
const libraryOf = async (get: ModelOpenOptions['vrm']): ReturnType<NonNullable<typeof get>> => {
  try {
    if (get === undefined) throw new Error('No `vrm`');
    return await get();
  } catch (error) {
    throw new ModelError('engine', error);
  }
};

async function gltf(three: Three, file: ModelFile, options: ModelOpenOptions): Promise<Loaded> {
  const said = gltfOf(file.bytes);
  if (partsOf(said).some((address) => !isBeside(address, file.base)))
    throw new ModelError('parts', 'It names files that are not beside it');
  if (needs(said, 'KHR_texture_basisu'))
    throw new ModelError('compressed', 'KTX2 textures are not supported');
  checkGltf(said);
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const loader = new GLTFLoader(new three.LoadingManager());
  let draco: { dispose: () => unknown } | undefined;
  if (uses(said, 'KHR_draco_mesh_compression')) {
    if (options.assets === undefined)
      throw new ModelError('compressed', 'Draco needs `assets`, the folder with its decoder');
    const { DRACOLoader } = await import('three/addons/loaders/DRACOLoader.js');
    const made = new DRACOLoader();
    made.setDecoderPath(`${options.assets.replace(/\/?$/u, '/')}draco/`);
    loader.setDRACOLoader(made);
    draco = made;
  }
  if (uses(said, 'EXT_meshopt_compression') || uses(said, 'KHR_meshopt_compression')) {
    const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
    loader.setMeshoptDecoder(MeshoptDecoder);
  }
  const avatar = avatarOf(said);
  if (avatar !== undefined && options.vrm !== undefined)
    teach(loader, await libraryOf(options.vrm));
  try {
    const folder = file.base === undefined ? '' : new URL('.', file.base).href;
    const { scene, animations, userData } = await loader.parseAsync(file.bytes.buffer, folder);
    // Those of VRM 0.x look away from the front
    const isOlder = avatar?.version === '0.x';
    if (isOlder) scene.rotation.y = Math.PI;
    const living = avatar && bringToLife(userData['vrm'], isOlder);
    // What moves the bones of a person and an animation would work against each other
    return { object: scene, animations: living === undefined ? animations : [], avatar, living };
  } finally {
    draco?.dispose();
  }
}

const still = (object: Object3D): Loaded => ({ object, animations: [] });

/** Reads the file into an object of three.js. Throws a `ModelError`, or what the loader throws. */
// oxlint-disable-next-line typescript/consistent-return -- every format is in the switch
export async function loadInto(
  three: Three,
  file: ModelFile,
  options: ModelOpenOptions,
): Promise<Loaded> {
  const { bytes, format } = file;
  switch (format) {
    case 'glb':
    case 'gltf': {
      return gltf(three, file, options);
    }
    case 'stl': {
      const length = binaryStl(bytes);
      if (length === undefined) {
        const corners = new three.BufferAttribute(stlCorners(bytes), 3);
        return still(
          shapeOf(three, new three.BufferGeometry().setAttribute('position', corners), false),
        );
      }
      const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
      // With more behind it, the loader could take it for one in text
      return still(shapeOf(three, new STLLoader().parse(bytes.buffer.slice(0, length)), false));
    }
    case 'ply': {
      checkPly(bytes);
      const { PLYLoader } = await import('three/addons/loaders/PLYLoader.js');
      const geometry = new PLYLoader().parse(bytes.buffer);
      return still(shapeOf(three, geometry, geometry.index === null));
    }
    case 'obj': {
      const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
      const object = new OBJLoader().parse(new TextDecoder().decode(bytes));
      // Its colors are in another file (.mtl), which is not asked for
      object.traverse((part) => {
        if (!(part instanceof three.Mesh)) return;
        // oxlint-disable-next-line typescript/no-unsafe-assignment -- three.js leaves its shape open
        const shape: BufferGeometry = part.geometry;
        part.material = surfaceOf(three, shape);
      });
      return still(object);
    }
    case '3mf': {
      const { check3mf } = await import('./threeMf');
      check3mf(bytes);
      const { ThreeMFLoader } = await import('three/addons/loaders/3MFLoader.js');
      return still(new ThreeMFLoader().parse(bytes.buffer));
    }
  }
}
