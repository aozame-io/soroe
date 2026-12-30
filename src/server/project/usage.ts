/**
 * Which stories use which part of which file. Unlike the graph of files (src/server/project/graph.ts), it
 * follows names: through `components/index.ts` to the component a story takes from it, and from a
 * function to the ones it calls. Behind the list of changed stories (src/server/project/listChanged.ts).
 *
 * What a module does when it loads (`customElements.define`, `import './setup'`) counts for every
 * story that loads it, however little the story takes from it. One exception: a style sheet that a
 * component imports only for its effect belongs to the component.
 */
import { isScript, isStyles, resolveImport, stylesImports } from './graph';
import { cachedModuleNames, ownStyles, WHOLE } from './moduleNames';
import { EFFECTS, type Binding, type ModuleNames } from './moduleTree';

/** A file with everything it imports, by what the import says. */
type Loaded = { names?: ModuleNames; links: Map<string, string> };

/** A part of a file: a unit, `export <name>`, or `load`, what happens when the file loads. */
export const partOf = (file: string, part: string): string => `${file}#${part}`;
export const LOAD = 'load';
/** An `export * from` that a name comes through: it may lead to another module after a change. */
export const starPart = (spec: string): string => `star ${spec}`;

type StoryUse = {
  id: string;
  /** In how many imports the story reaches the change (0: the story itself changed). */
  depth: number;
  /** The change is no further away from the story's `component` than from the story. */
  own: boolean;
};

export type UsageGraph = {
  /** Every file that a story loads, also when it uses nothing of it. */
  files: ReadonlySet<string>;
  /** The stories that use one of `parts`. */
  users: (parts: readonly string[]) => StoryUse[];
};

export type StoryEntry = { id: string; file: string; exportName: string };

/** The specifiers in a module, each once. */
function specsOf(names: ModuleNames): Set<string> {
  return new Set([
    ...names.bare,
    ...names.stars,
    ...[...names.imports.values()].map((b) => b.spec),
    ...[...names.exports.values()].flatMap((e) => ('from' in e ? [e.from.spec] : [])),
    ...[...names.units.values()].flatMap((u) => u.dynamic),
  ]);
}

async function load(file: string): Promise<Loaded> {
  if (!isScript(file)) {
    const found = isStyles(file) ? await stylesImports(file) : [];
    return { links: new Map(found.map((f) => [f, f])) };
  }
  const source = await Bun.file(file)
    .text()
    .catch(() => '');
  const names = await cachedModuleNames(file, source);
  const links = await Promise.all(
    [...specsOf(names)].map(async (spec) => [spec, await resolveImport(spec, file)] as const),
  );
  return {
    names,
    links: new Map(links.flatMap(([spec, to]) => (to === undefined ? [] : [[spec, to]]))),
  };
}

async function loadAll(files: readonly string[]): Promise<Map<string, Loaded>> {
  const out = new Map<string, Loaded>();
  const seen = new Set(files);
  const read = async (file: string): Promise<void> => {
    const loaded = await load(file);
    out.set(file, loaded);
    const next = [...new Set(loaded.links.values())].filter((f) => !seen.has(f));
    next.forEach((f) => {
      seen.add(f);
    });
    await Promise.all(next.map(read));
  };
  await Promise.all([...seen].map(read));
  return out;
}

/** An edge says "uses"; `far` when it crosses from a file to one it imports. */
type Edge = { to: string; far: boolean };
const near = (to: string): Edge => ({ to, far: false });
const far = (to: string): Edge => ({ to, far: true });

/** What each part uses, asked for part by part. */
function edges(modules: ReadonlyMap<string, Loaded>) {
  const namesOf = (file: string): ModuleNames | undefined => modules.get(file)?.names;

  /** The module that has the export `name`, which may come through `export *`. */
  const exporter = (file: string, name: string, seen = new Set<string>()): string | undefined => {
    const names = namesOf(file);
    if (names === undefined || seen.has(file)) return undefined;
    if (names.whole || names.exports.has(name)) return file;
    seen.add(file);
    return names.stars
      .map((spec) => modules.get(file)?.links.get(spec))
      .map((to) => (to === undefined ? undefined : exporter(to, name, seen)))
      .find((found) => found !== undefined);
  };
  const units = (file: string): string[] =>
    [...(namesOf(file)?.units.keys() ?? [])].map((unit) => partOf(file, unit));

  /** The parts that a name of another module stands for. */
  const target = (file: string, { spec, name }: Binding): string[] => {
    const to = modules.get(file)?.links.get(spec);
    if (to === undefined) return [];
    return namesOf(to) === undefined ? [partOf(to, WHOLE)] : [partOf(to, `export ${name}`)];
  };

  const ofExport = (file: string, names: ModuleNames, name: string): string[] => {
    if (names.whole) return [partOf(file, WHOLE)];
    if (name === '*')
      return [
        ...[...names.exports.keys()].map((n) => partOf(file, `export ${n}`)),
        ...names.stars.flatMap((spec) => [
          partOf(file, starPart(spec)),
          ...target(file, { spec, name: '*' }),
        ]),
      ];
    const found = names.exports.get(name);
    if (found === undefined) {
      const through = names.stars.find((spec) => {
        const to = modules.get(file)?.links.get(spec);
        return to !== undefined && exporter(to, name) !== undefined;
      });
      // Not a name it exports: a CommonJS module, for one
      return through === undefined
        ? units(file)
        : [partOf(file, starPart(through)), ...target(file, { spec: through, name })];
    }
    if ('from' in found) return target(file, found.from);
    const parts = ofName(file, names, found.local).map(({ to }) => to);
    return parts.length === 0 && !names.imports.has(found.local) ? units(file) : parts;
  };

  /** What a variable of the module stands for: a unit of its own, or something imported. */
  const ofName = (file: string, names: ModuleNames, name: string): Edge[] => {
    const unit = names.owner.get(name);
    if (unit !== undefined) return [near(partOf(file, unit))];
    const from = names.imports.get(name);
    return from === undefined ? [] : target(file, from).map(far);
  };

  const ofUnit = (file: string, names: ModuleNames, name: string): Edge[] => {
    const unit = names.units.get(name);
    if (unit === undefined) return [];
    return [
      ...[...unit.refs].flatMap((ref) => ofName(file, names, ref)),
      ...[...unit.dynamic, ...ownStyles(names)].flatMap((spec) =>
        target(file, { spec, name: '*' }).map(far),
      ),
    ];
  };

  const ofLoad = (file: string, { names, links }: Loaded): Edge[] => {
    if (names === undefined) return [];
    const own = ownStyles(names);
    return [
      ...(names.units.has(EFFECTS) ? [near(partOf(file, EFFECTS))] : []),
      ...names.bare
        .filter((spec) => !own.includes(spec))
        .flatMap((spec) => target(file, { spec, name: '*' }).map(far)),
      ...[...links.values()].map((to) => far(partOf(to, LOAD))),
    ];
  };

  return {
    exporter,
    units,
    ofName,
    of: (part: string): Edge[] => {
      const at = part.lastIndexOf('#');
      const [file, name] = [part.slice(0, at), part.slice(at + 1)];
      const loaded = modules.get(file);
      if (loaded === undefined) return [];
      if (name === LOAD) return ofLoad(file, loaded);
      if (loaded.names === undefined)
        return [...loaded.links.values()].map((to) => far(partOf(to, WHOLE)));
      return name.startsWith('export ')
        ? ofExport(file, loaded.names, name.slice('export '.length)).map(near)
        : ofUnit(file, loaded.names, name);
    },
  };
}

const story = (id: string): string => `story ${id}`;
const component = (id: string): string => `component ${id}`;

/** The variable that `component` names in the meta of the story, or in the story itself. */
function componentOf(names: ModuleNames, exportName: string): string | undefined {
  const unitOf = (name: string) => names.units.get(names.owner.get(name) ?? '');
  // An export's own declaration first, then those it names (`const meta = {...}; export default meta`)
  const units = ['default', exportName].flatMap((name) => {
    const found = names.exports.get(name);
    if (found === undefined || !('local' in found)) return [];
    return [found.local, ...(unitOf(found.local)?.refs ?? [])].map(unitOf);
  });
  return units.find((unit) => unit?.component !== undefined)?.component;
}

/**
 * The parts that the stories use, and those of `whole` files, of which everything counts (the
 * preview, which every story runs).
 */
export async function usageGraph(
  stories: readonly StoryEntry[],
  whole: readonly string[] = [],
): Promise<UsageGraph> {
  const modules = await loadAll([...new Set([...stories.map((s) => s.file), ...whole])]);
  const graph = edges(modules);
  const everything = (file: string): Edge[] => [...graph.units(file), partOf(file, LOAD)].map(near);

  /** Who uses a part, for the way back from a change to the stories. */
  const usedBy = new Map<string, { from: string; far: boolean }[]>();
  const open: string[] = [];
  const known = new Set<string>();
  const connect = (from: string, uses: readonly Edge[]): void => {
    uses.forEach(({ to, far: crosses }) => {
      const list = usedBy.get(to);
      if (list === undefined) usedBy.set(to, [{ from, far: crosses }]);
      else list.push({ from, far: crosses });
      if (known.has(to)) return;
      known.add(to);
      open.push(to);
    });
  };
  stories.forEach(({ id, file, exportName }) => {
    const names = modules.get(file)?.names;
    if (names === undefined) return;
    if (graph.exporter(file, exportName) === undefined || names.whole) {
      connect(story(id), everything(file));
      return;
    }
    const meta = names.exports.has('default') ? [near(partOf(file, 'export default'))] : [];
    connect(story(id), [
      ...meta,
      near(partOf(file, `export ${exportName}`)),
      near(partOf(file, LOAD)),
    ]);
    const about = componentOf(names, exportName);
    if (about !== undefined) connect(component(id), graph.ofName(file, names, about));
  });
  whole.forEach((file) => {
    connect(story(file), everything(file));
  });
  // oxlint-disable-next-line no-restricted-syntax -- 見つけた部分を、無くなるまで順にたどる
  while (open.length > 0) {
    const part = open.pop();
    if (part !== undefined) connect(part, graph.of(part));
  }

  const users = (parts: readonly string[]): StoryUse[] => {
    const depths = new Map<string, number>();
    /** Gives the parts, and what uses them in the same file, their depth; gives who imports them. */
    const reach = (from: readonly string[], depth: number): string[] => {
      const layer = from.filter((part) => !depths.has(part));
      const importers: string[] = [];
      // oxlint-disable-next-line no-restricted-syntax -- 同じ深さの部分を、無くなるまで順にたどる
      while (layer.length > 0) {
        const part = layer.pop();
        if (part === undefined || depths.has(part)) continue;
        depths.set(part, depth);
        usedBy.get(part)?.forEach((user) => {
          (user.far ? importers : layer).push(user.from);
        });
      }
      return importers;
    };
    let layer: readonly string[] = parts;
    // oxlint-disable-next-line no-restricted-syntax -- import 1 つ分ずつ遠くへ進む（近いほうの深さが先に決まる）
    for (let depth = 0; layer.length > 0; depth += 1) layer = reach(layer, depth);
    return [...stories.map((s) => s.id), ...whole].flatMap((id) => {
      const depth = depths.get(story(id));
      return depth === undefined ? [] : [{ id, depth, own: depths.get(component(id)) === depth }];
    });
  };
  return { files: new Set(modules.keys()), users };
}
