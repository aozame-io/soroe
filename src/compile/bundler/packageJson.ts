/**
 * What Soroe reads of a package.json: the project's own, and those of its dependencies. A model per
 * use, so that no reader checks the parts that another one wants.
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインは同期で答える
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  fallback,
  lazy,
  null_,
  unknown,
  type GenericSchema,
  type InferOutput,
} from '#vendor/valibot.js';

import { fieldsOf, listOf, tableOf } from '../../shared/model/lists';
import { Address, Path, Title, Word } from '../../shared/model/names';
import { readJson } from '../../shared/model/read';

/** By package name. The versions are not looked at. */
const Dependencies = tableOf(Word, unknown());

const PackageJson = fieldsOf({
  name: Word,
  dependencies: Dependencies,
  devDependencies: Dependencies,
  /** The package's published catalog (Storybook's package composition). */
  storybook: fieldsOf({ url: Address, title: Title }),
});
export type PackageJson = InferOutput<typeof PackageJson>;

/** `undefined` for text that is not JSON. JSON that is no object says nothing. */
export const readPackageJson = (json: string): PackageJson | undefined =>
  readJson(fallback(PackageJson, {}), json);

/** The names of the packages the project asks for, each once. */
export const dependencyNames = ({ dependencies, devDependencies }: PackageJson): string[] => [
  ...new Set([dependencies, devDependencies].flatMap((table) => Object.keys(table ?? {}))),
];

/** An `exports` map: a file, conditions or subpaths to look further in, or a list of tries. */
export type Exports = string | null | Exports[] | { [key: string]: Exports };

const Exports: GenericSchema<unknown, Exports> = lazy((value) => {
  if (Array.isArray(value)) return listOf(Exports);
  // It closes a subpath that a pattern would open
  if (value === null) return null_();
  return typeof value === 'string' ? Path : tableOf(Word, Exports);
});

/** Where the files of a package are. */
const PackageEntries = fieldsOf({
  name: Word,
  exports: Exports,
  types: Path,
  typings: Path,
  style: Path,
  sass: Path,
  less: Path,
  /** Stylesheets look for it as they look for `style`. */
  default: Path,
});
export type PackageEntries = InferOutput<typeof PackageEntries>;

/** The package.json in `dir` as far as `model` reads it: nothing without one that is JSON. */
export function packageFile<Fields extends object>(
  model: GenericSchema<unknown, Fields>,
  dir: string,
): Fields | undefined {
  let text: string;
  try {
    text = readFileSync(join(dir, 'package.json'), 'utf8');
  } catch {
    return undefined;
  }
  return readJson(model, text);
}

export const packageEntries = (dir: string): PackageEntries =>
  packageFile(PackageEntries, dir) ?? {};

export const packageDependencies = (dir: string): PackageJson =>
  packageFile(PackageJson, dir) ?? {};
