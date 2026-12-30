/** Prints a `next.config` as JSON. nextConfig.ts runs it: `bun readConfig.ts <file> <phase>`. */
import { callConfig } from './nextConfig';

/** The arguments of the command → what it prints: a line of its own, after what the config printed. */
export async function configLine([file = '', phase = '']: string[]): Promise<string> {
  const config: unknown = await callConfig(await import(file), phase);
  return `\n${JSON.stringify(config ?? {})}\n`;
}

if (import.meta.main) process.stdout.write(await configLine(process.argv.slice(2)));
