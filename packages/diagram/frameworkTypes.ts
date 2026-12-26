import { bundleTypes } from '../../scripts/bundleTypes';
import type { Framework } from './frameworks';

/** The declarations of all that `entry` gives, in one file, with the types of the framework (also for the packages beside this one). */
export async function frameworkTypes(entry: string, framework: Framework): Promise<string> {
  const dts = await bundleTypes(entry, { conditions: [framework] });
  // The type of an element of hono/jsx: from the script that JSX is written with, not from its twin for debugging
  return dts.replaceAll('hono/jsx/jsx-dev-runtime', 'hono/jsx/jsx-runtime');
}
