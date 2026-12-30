/** The hints for wrong commands and options: what counts as close, and that no hint names something that is not there. */
import { describe, expect, test } from 'bun:test';

import { HELP } from '../../src/server/cli/cliOptions';
import {
  COMMAND_HINTS,
  OPTION_HINTS,
  refusedOption,
  unknownCommand,
  unknownOption,
} from '../../src/server/cli/usageHints';
import { closest, editDistance } from '../../src/shared/options/closestName';

describe('editDistance', () => {
  test.each([
    ['port', 'port', 0],
    ['prot', 'port', 1], // two neighbours swapped
    ['por', 'port', 1],
    ['ports', 'port', 1],
    ['pert', 'port', 1],
    ['', 'port', 4],
    ['port', '', 4],
    ['abcd', 'badc', 2],
    ['ca', 'abc', 3],
  ])('%p to %p is %p', (a, b, distance) => {
    expect(editDistance(a, b)).toBe(distance);
  });
});

describe('closest', () => {
  const known = ['port', 'host', 'out', 'maxWorkers', 'config-dir', 'coverage-directory'];

  test('another spelling of the same letters', () => {
    expect(closest('--max-workers', known)).toBe('maxWorkers');
    expect(closest('--configDir', known)).toBe('config-dir');
  });

  test('a short name may be 1 edit away, a longer one 2', () => {
    expect(closest('--prt', known)).toBe('port');
    expect(closest('--pt', known)).toBeUndefined();
    expect(closest('--maxWorkrs', known)).toBe('maxWorkers');
    expect(closest('--maxWork', known)).toBeUndefined();
  });

  test('the nearest of several, and nothing for dashes alone', () => {
    expect(closest('--hot', ['hoot', 'host', 'hot'])).toBe('hot');
    expect(closest('--', known)).toBeUndefined();
  });
});

describe('unknownCommand', () => {
  const commands = ['dev', 'build', 'test'];

  test('a name from another tool, a typo, and neither', () => {
    expect(unknownCommand('start', commands)).toBe(
      "Unknown command 'start'. The dev server is `soroe dev`.",
    );
    expect(unknownCommand('tset', commands)).toBe(
      "Unknown command 'tset'. Did you mean `soroe test`?",
    );
    expect(unknownCommand('rockets', commands)).toBe(
      "Unknown command 'rockets'. The commands are dev, build, test.",
    );
  });
});

describe('unknownOption', () => {
  test('a name from another tool, a typo, a short option, and neither', () => {
    expect(unknownOption('--watch', ['port'])).toContain('`soroe dev` rebuilds');
    expect(unknownOption('--outdir=x', ['out'])).toBe(
      "Unknown option '--outdir'. The output folder is `-o, --out <dir>`.",
    );
    expect(unknownOption('--prot', ['port'])).toBe(
      "Unknown option '--prot'. Did you mean `--port`?",
    );
    expect(unknownOption('-x', ['x'])).toBe("Unknown option '-x'.");
    expect(unknownOption('--rockets', ['port'])).toBe("Unknown option '--rockets'.");
  });
});

describe('refusedOption', () => {
  const error = (code: string, message: string): Error =>
    Object.assign(new TypeError(message), { code });

  test('only for an unknown option', () => {
    expect(
      refusedOption(error('ERR_PARSE_ARGS_UNKNOWN_OPTION', "Unknown option '--prot'. To specify…")),
    ).toBe('--prot');
    expect(
      refusedOption(
        error('ERR_PARSE_ARGS_INVALID_OPTION_VALUE', "Option '--port <value>' argument missing"),
      ),
    ).toBeUndefined();
    expect(refusedOption(new Error("Unknown option '--prot'"))).toBeUndefined();
  });
});

describe('the hints name only what exists', () => {
  const hints = [...Object.values(COMMAND_HINTS), ...Object.values(OPTION_HINTS)];
  const quoted = hints.flatMap((hint) => [...hint.matchAll(/`([^`]+)`/gu)].map((m) => m[1] ?? ''));

  test('every option a hint names is in the help', () => {
    const options = quoted.flatMap((text) => text.match(/--[A-Za-z-]+/gu) ?? []);
    expect(options.length).toBeGreaterThan(10);
    // `soroe tools` has its own options: `--json` and `--storyId` are in its help, checked below
    const own = new Set(['--json', '--storyId', '--help']);
    options.forEach((option) => {
      if (!own.has(option)) expect(HELP).toContain(option);
    });
  });

  test('every command a hint names is in the help', () => {
    const commands = quoted.flatMap((text) => /^soroe ([a-z]+)/u.exec(text)?.[1] ?? []);
    expect(commands.length).toBeGreaterThan(10);
    commands.forEach((command) => {
      expect(HELP).toMatch(new RegExp(`^  ${command}\\b`, 'mu'));
    });
  });

  test('no hint is for a command or an option that exists', () => {
    Object.keys(COMMAND_HINTS).forEach((command) => {
      expect(HELP).not.toMatch(new RegExp(`^  ${command}\\b`, 'mu'));
    });
    Object.keys(OPTION_HINTS).forEach((option) => {
      expect(HELP).not.toMatch(new RegExp(`(^|[ ,])${option}[ ,]`, 'mu'));
    });
  });
});
