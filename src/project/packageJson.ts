/** What Soroe reads of a package.json: the project's own, and those of its dependencies. */
import { fallback, unknown, type InferOutput } from '#vendor/valibot.js';

import { fieldsOf, tableOf } from '../model/lists';
import { Address, Title, Word } from '../model/names';
import { readJson } from '../model/read';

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
