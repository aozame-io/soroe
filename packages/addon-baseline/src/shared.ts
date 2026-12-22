/** What the build, the canvas and the catalog UI of the addon share. */

export const ADDON_ID = 'soroe/baseline';
export const PANEL_ID = `${ADDON_ID}/panel`;
/** `parameters.baseline` */
export const PARAM_KEY = 'baseline';
/** UI → canvas: check the story on screen (its id). */
export const CHECK_EVENT = `${ADDON_ID}/check`;
/** Canvas → UI: a `Report`. */
export const RESULT_EVENT = `${ADDON_ID}/result`;

/** The lowest support a story should need: a Baseline status, or "in Baseline by the end of" a year. */
export type Target = 'widely' | 'newly' | number;

export type BaselineParameters = {
  /** Default: `'widely'`. */
  target?: Target;
  /** `'todo'` (default) reports in the panel, `'error'` also fails `soroe test`, `'off'` checks nothing. */
  test?: 'todo' | 'error' | 'off';
  /** Ids of features to accept anyway (`'accent-color'`), as shown in the panel. */
  ignore?: string[];
};

/** 0: limited availability, 1: newly available, 2: widely available. */
export type Status = 0 | 1 | 2;

/** One entry of browser-compat-data: its status, its feature (index in `features`), when it became Baseline. */
export type Entry = [status: Status, feature: number, since: string];
/** A use of a web API in a file: its compat key, the code, and whether the file tests for it first. */
export type ApiUse = [key: string, code: string, detected: boolean];

/** `manifests/baseline.json`, written by the preset. */
export type BaselineManifest = {
  v: 1;
  features: [id: string, name: string][];
  keys: Record<string, Entry>;
  /** Project file (from the root) → the web APIs it uses. */
  files: Record<string, ApiUse[]>;
  /** Story file (its `importPath`) → the project files it imports, directly or not. */
  stories: Record<string, string[]>;
};

/** Why a use does no harm where the feature is missing. */
export type Cover = 'supports' | 'fallback' | 'detected';
export type Use = {
  kind: 'css' | 'html' | 'js';
  key: string;
  /** The code: a declaration, a tag, an expression. */
  code: string;
  cover?: Cover | undefined;
  /** Selector of the elements (CSS and HTML). */
  selector?: string | undefined;
  /** The file (JavaScript). */
  file?: string | undefined;
};

export type FeatureResult = {
  id: string;
  name: string;
  status: Status;
  /** `2024-05-13`, or `''` while it is not in Baseline. */
  since: string;
  uses: Use[];
};

export type Report = {
  storyId: string;
  target: Target;
  /** `parameters.baseline.test: 'error'` */
  strict: boolean;
  /** Features of the HTML and CSS below the target; these can fail a test. */
  outside: FeatureResult[];
  /** Below the target, but every use is covered by `@supports` or a fallback. */
  covered: FeatureResult[];
  /** Web APIs of the files the story imports, below the target. For information only. */
  scripts: FeatureResult[];
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export type Settings = Required<BaselineParameters>;

export function settingsOf(parameters: Record<string, unknown>): Settings {
  const given = parameters[PARAM_KEY];
  const { target, test, ignore, disable } = isRecord(given) ? given : {};
  return {
    target: target === 'newly' || typeof target === 'number' ? target : 'widely',
    test: disable === true || test === 'off' ? 'off' : test === 'error' ? 'error' : 'todo',
    ignore: Array.isArray(ignore) ? ignore.filter((id) => typeof id === 'string') : [],
  };
}

export function meets([status, , since]: Entry, target: Target): boolean {
  if (typeof target === 'number') return status > 0 && Number(since.slice(0, 4)) <= target;
  return status >= (target === 'newly' ? 1 : 2);
}

const isSame = (a: Use, b: Use): boolean =>
  a.code === b.code && a.file === b.file && a.selector === b.selector && a.cover === b.cover;

/** The features below the target with their uses, limited ones first. */
function group(manifest: BaselineManifest, uses: Use[], target: Target): FeatureResult[] {
  const byId = new Map<string, FeatureResult>();
  for (const use of uses) {
    const entry = manifest.keys[use.key];
    if (entry === undefined || meets(entry, target)) continue;
    const [status, index, since] = entry;
    const [id, name] = manifest.features[index] ?? ['', ''];
    const found = byId.get(id) ?? { id, name, status, since, uses: [] };
    // The feature is as well supported as the least supported part of it that is used
    if (status < found.status || (status === found.status && since > found.since)) {
      found.status = status;
      found.since = since;
    }
    if (!found.uses.some((u) => isSame(u, use))) found.uses.push(use);
    byId.set(id, found);
  }
  return [...byId.values()].toSorted((a, b) => a.status - b.status || a.name.localeCompare(b.name));
}

const isCovered = (f: FeatureResult): boolean => f.uses.every((u) => u.cover !== undefined);

export function report(
  storyId: string,
  manifest: BaselineManifest,
  uses: Use[],
  settings: Settings,
): Report {
  const { target, ignore, test } = settings;
  const kept = (f: FeatureResult): boolean => !ignore.includes(f.id);
  const page = group(
    manifest,
    uses.filter((u) => u.kind !== 'js'),
    target,
  ).filter(kept);
  return {
    storyId,
    target,
    strict: test === 'error',
    outside: page.filter((f) => !isCovered(f)),
    covered: page.filter(isCovered),
    scripts: group(
      manifest,
      uses.filter((u) => u.kind === 'js'),
      target,
    ).filter((f) => kept(f) && !isCovered(f)),
  };
}
