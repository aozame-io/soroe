import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runSkills, skillsCommand } from '../src/skills/cli';
import { skillInputs, skillText } from '../src/skills/content';
import { AGENTS_SECTION, installSkills, withSection } from '../src/skills/install';

const work = await mkdtemp(join(tmpdir(), 'soroe-skills-'));
afterAll(() => rm(work, { recursive: true, force: true }));

const app = join(import.meta.dir, '..', 'examples/apps/react');

describe('skill texts', () => {
  const base = {
    previewFile: '.soroe/preview.ts',
    csfFactories: false,
    typescript: true,
    msw: false,
  };

  test('component-docs runs the docs tools', () => {
    expect(skillText('component-docs', base)).toContain('bunx soroe tools docs show --id <id>');
  });

  test('write-stories follows the project: types, CSF Factories, MSW', () => {
    expect(skillText('write-stories', base)).toContain('`satisfies Meta<typeof Button>`');
    expect(skillText('write-stories', base)).toContain('has no MSW setup');
    const factories = skillText('write-stories', { ...base, csfFactories: true, msw: true });
    expect(factories).toContain('preview.meta({ component: Button })');
    expect(factories).toContain('beforeEach({ msw })');
    expect(skillText('write-stories', { ...base, typescript: false })).toContain(
      'Export the meta as the default export',
    );
  });

  test('test-stories runs the test tool', () => {
    expect(skillText('test-stories', base)).toContain('bunx soroe tools test run --changed');
  });

  test('inputs are read from the preview file and package.json', async () => {
    await Bun.write(
      join(work, 'p/package.json'),
      '{"devDependencies":{"msw-storybook-addon":"3"}}',
    );
    await Bun.write(join(work, 'p/.soroe/preview.js'), 'export default definePreview({});');
    const inputs = await skillInputs(join(work, 'p'), join(work, 'p/.soroe/preview.js'));
    expect(inputs).toEqual({
      previewFile: '.soroe/preview.js',
      csfFactories: true,
      typescript: false,
      msw: true,
    });
    const none = await skillInputs(join(work, 'nothing'), undefined);
    expect(none.previewFile).toBeUndefined();
    const missing = await skillInputs(join(work, 'nothing'), join(work, 'nothing/preview.ts'));
    expect(missing.csfFactories).toBe(false);
  });
});

describe('the AGENTS.md section', () => {
  test('is added after other text, updated in place, and left alone when current', () => {
    expect(withSection(undefined)).toBe(AGENTS_SECTION);
    const added = withSection('# Project\n');
    expect(added).toBe(`# Project\n\n${AGENTS_SECTION}`);
    expect(withSection(added)).toBeUndefined();
    const old = (added ?? '').replace('## UI catalog (soroe)', '## Old title');
    expect(withSection(`${old}\nMore rules.\n`)).toBe(`${added ?? ''}\nMore rules.\n`);
    expect(withSection('a\r\nb\r\n')).toContain('<!-- END:soroe-skills -->\r\n');
  });

  test('install writes the skills, AGENTS.md and a CLAUDE.md that does not import it', async () => {
    const root = join(work, 'install');
    await Bun.write(join(root, 'CLAUDE.md'), '# Rules\n');
    const written = await installSkills(root);
    expect(written).toContain('.claude/skills/component-docs/SKILL.md');
    expect(written).toContain('.agents/skills/test-stories/SKILL.md');
    expect(written).toContain('AGENTS.md');
    expect(written).toContain('CLAUDE.md');
    const skill = await Bun.file(join(root, '.claude/skills/write-stories/SKILL.md')).text();
    expect(skill).toStartWith('---\nname: write-stories\ndescription: ');
    expect(skill).toContain('Run `bunx soroe skills write-stories`');
    expect(await installSkills(root)).toEqual([]);

    const importing = join(work, 'importing');
    await Bun.write(join(importing, 'CLAUDE.md'), '@AGENTS.md\n');
    expect(await installSkills(importing)).not.toContain('CLAUDE.md');
  });
});

describe('soroe skills', () => {
  const run = (...args: string[]): ReturnType<typeof skillsCommand> => skillsCommand(args);

  test('prints the help, one skill or all of them', async () => {
    const help = await run();
    expect(help.out).toContain('component-docs  Look up');
    const one = await run('component-docs', '--cwd', app);
    expect(one.out).toStartWith('# Component docs of the catalog');
    const all = await run('--all', '--cwd', app);
    expect(all.out.split('\n---\n')).toHaveLength(3);
  });

  test('rejects unknown skills and extra arguments', async () => {
    expect(await run('nope')).toEqual({
      code: 1,
      out: 'Unknown skill "nope". Available skills: component-docs, write-stories, test-stories.',
    });
    const both = await run('test-stories', '--all');
    expect(both.out).toContain('`--all` prints every skill');
    const extra = await run('test-stories', 'x');
    expect(extra.out).toStartWith('Unexpected arguments: "x".');
  });

  test('install reports what it wrote, then that it is up to date', async () => {
    const root = join(work, 'cli');
    const first = await run('install', '--cwd', root);
    expect(first.out).toContain('Wrote .agents/skills/component-docs/SKILL.md');
    const second = await run('install', '--cwd', root);
    expect(second.out).toContain('up to date');
  });
});

test('runSkills prints the result and returns the exit code', async () => {
  expect(await runSkills(['nope'])).toBe(1);
  expect(await runSkills(['--help'])).toBe(0);
});
