/** What the two processes of the Nuxt support hand each other (./project.ts and ./readNuxt.ts). */
import { boolean, object, type GenericSchema } from '#vendor/valibot.js';

import { fieldsOf, listOf, Table, tableOf } from '../../../shared/model/lists';
import { Path, ShownDescription, Word } from '../../../shared/model/names';
import { amount, text } from '../../../shared/model/text';
import type { NuxtManifest } from './project';

/** What the preset (`nuxt({ ... })`) asks for. */
export const SettingsModel = fieldsOf({ disabledModules: listOf(Path) });

const Count = amount('Count', { min: -1_000_000, max: 1_000_000, whole: false });
const Code = text('Code', { min: 0, max: 10_000_000 });
/** Nuxt gives an empty one for what is not said. */
const Said = text('Said', { min: 0, max: 4096 });

export const ManifestModel: GenericSchema<unknown, NuxtManifest> = object({
  root: Path,
  nuxtDir: Path,
  buildDir: Path,
  srcDir: Path,
  layers: listOf(Path),
  publicDirs: listOf(Path),
  alias: tableOf(Path, Said),
  define: tableOf(Word, Code),
  sass: Table,
  postcss: boolean(),
  imports: listOf(object({ name: Word, as: Word, from: Path, priority: Count })),
  components: listOf(object({ name: Word, filePath: Path, export: Word, mode: Said })),
  keyed: listOf(object({ name: Word, argumentLength: Count })),
  warnings: listOf(ShownDescription),
  watched: object({ sources: listOf(Path), dirs: listOf(Path) }),
});
