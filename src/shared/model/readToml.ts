/** `readJson` for TOML. Apart from read.ts, which browsers load: only Bun reads TOML. */
import type { GenericSchema, InferOutput } from '#vendor/valibot.js';

import { read } from './read';

/** Throws for text that is not TOML, as Bun itself does with a wrong bunfig.toml. */
export const readToml = <const S extends GenericSchema>(
  model: S,
  toml: string,
): InferOutput<S> | undefined => read(model, Bun.TOML.parse(toml));
