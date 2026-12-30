/**
 * PR の本文に書く「撮る画面の一覧」の読み方（scripts/ci/prShots.ts と scripts/ci/prShotsTake.ts が使う）。
 * 読むのは場所・大きさ・決まった形の操作だけで、コードは受け取らない。
 */
/** PR の本文で、撮る画面の一覧を囲む印 */
export const RECIPE_OPEN = '<!-- soroe-shots';
export const MAX_SHOTS = 12;
export const MAX_STEPS = 10;

/** 撮る前にする操作。`frame` は、ストーリーの中（preview のフレーム）を相手にする */
export type Step =
  | { click: string; frame: boolean }
  | { hover: string; frame: boolean }
  | { press: string }
  | { wait: number };

export type Shot = {
  /** 写真の題（何の画面か） */
  name: string;
  /** カタログのフォルダー（リポジトリの根から。例: examples/react） */
  catalog: string;
  /** カタログの中の場所（`/?path=/story/button--primary` など） */
  path: string;
  width: number;
  height: number;
  dark: boolean;
  fullPage: boolean;
  /** 開いたあと、撮る前にする操作（メニューを開く、タブを替えるなど） */
  steps: Step[];
  /** 操作のあいだを動画にも撮る */
  video: boolean;
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const CATALOG = /^(?:examples|packages|e2e\/fixtures)(?:\/[\w-]+)+$/u;

function size(v: unknown, usual: number, min: number, max: number, what: string): number {
  if (v === undefined) return usual;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max)
    throw new Error(`${what} は ${String(min)}〜${String(max)} の整数で書く`);
  return v;
}

const isSelector = (v: unknown): v is string =>
  typeof v === 'string' && v.trim() !== '' && v.length <= 200;

function toStep(v: unknown, where: string): Step {
  if (isRecord(v)) {
    const frame = v['frame'] === true;
    if (isSelector(v['click'])) return { click: v['click'], frame };
    if (isSelector(v['hover'])) return { hover: v['hover'], frame };
    if (typeof v['press'] === 'string' && /^[\w+]{1,30}$/u.test(v['press']))
      return { press: v['press'] };
    if (typeof v['wait'] === 'number' && v['wait'] >= 0 && v['wait'] <= 3000)
      return { wait: v['wait'] };
  }
  throw new Error(
    `${where}: steps は { "click": セレクター }・{ "hover": セレクター }・{ "press": キー }・{ "wait": 3000 までのミリ秒 } で書く`,
  );
}

function toSteps(v: unknown, where: string): Step[] {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > MAX_STEPS)
    throw new Error(`${where}: steps は ${String(MAX_STEPS)} 個までの配列で書く`);
  return v.map((step) => toStep(step, where));
}

function toShot(v: unknown, at: number): Shot {
  const where = `${String(at + 1)} 件目`;
  if (!isRecord(v)) throw new Error(`${where}: { "name", "catalog", "path" } の形で書く`);
  const { name, catalog, path } = v;
  if (typeof name !== 'string' || name.trim() === '') throw new Error(`${where}: name が無い`);
  if (typeof catalog !== 'string' || !CATALOG.test(catalog))
    throw new Error(`${where}: catalog は examples/react のように、カタログのフォルダーを書く`);
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//'))
    throw new Error(`${where}: path は / から書く（カタログの中の場所）`);
  return {
    name: name.trim(),
    catalog,
    path,
    width: size(v['width'], 1280, 320, 1920, `${where}: width`),
    height: size(v['height'], 720, 200, 2000, `${where}: height`),
    dark: v['dark'] === true,
    fullPage: v['fullPage'] === true,
    steps: toSteps(v['steps'], where),
    video: v['video'] === true,
  };
}

/**
 * PR の本文から、撮る画面の一覧を読む。書き方:
 *
 *   <!-- soroe-shots
 *   [{ "name": "部品の一覧", "catalog": "examples/react", "path": "/?path=/grid" }]
 *   -->
 *
 * 一覧が無ければ空。書き方が違えば、どこが違うかを投げる。読むのは場所・大きさ・決まった形の操作だけで、
 * コードは受け取らない。
 */
export function parseRecipe(body: string): Shot[] {
  const start = body.indexOf(RECIPE_OPEN);
  if (start === -1) return [];
  const end = body.indexOf('-->', start);
  if (end === -1) throw new Error('soroe-shots の印が閉じていない（--> が無い）');
  let list: unknown;
  try {
    list = JSON.parse(body.slice(start + RECIPE_OPEN.length, end));
  } catch {
    throw new Error('soroe-shots の中身が JSON として読めない');
  }
  if (!Array.isArray(list)) throw new Error('soroe-shots の中身は配列で書く');
  if (list.length > MAX_SHOTS) throw new Error(`撮れるのは ${String(MAX_SHOTS)} 枚まで`);
  return list.map((v, i) => toShot(v, i));
}
