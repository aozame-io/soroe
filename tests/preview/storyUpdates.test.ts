/** Args and globals a story changes itself, in a canvas without a manager (`soroe test`). */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Controller } from '../../src/client/preview/controller';
import { followStoryUpdates } from '../../src/client/preview/storyUpdates';
import { RESET_STORY_ARGS, UPDATE_GLOBALS, UPDATE_STORY_ARGS } from '../../src/coreEvents';
import { runTests } from '../../src/runner/runner';
import { emit } from '../../src/story/hub';
import { warmChrome } from '../chrome';

warmChrome();

const STORIES = `
import { useArgs, useEffect, useGlobals, useState } from '@soroe/soroe/preview-api';
import { expect, waitFor } from '@soroe/soroe/test';
export default { title: 'Updates' };

const checkbox = (args) => {
  const [, updateArgs, resetArgs] = useArgs();
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = args.checked;
  box.addEventListener('change', () => (box.checked ? updateArgs({ checked: true }) : resetArgs()));
  const root = document.createElement('label');
  root.append(box, args.checked ? 'on' : 'off');
  return root;
};
const click = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('checkbox'));
  await waitFor(() => expect(canvas.getByText('on')).toBeVisible());
  await userEvent.click(canvas.getByRole('checkbox'));
  await waitFor(() => expect(canvas.getByText('off')).toBeVisible());
};
export const Controlled = { args: { checked: false }, render: checkbox, play: click };
export const FailsAfterUpdate = {
  args: { checked: false },
  render: checkbox,
  play: async (context) => {
    await click(context);
    throw new Error('the end of play');
  },
};
export const DecoratorState = {
  decorators: [
    (Story) => {
      const [, setReady] = useState(false);
      useEffect(() => void setTimeout(() => setReady(true), 20), []);
      return Story();
    },
  ],
  render: () => '<p>x</p>',
  play: async () => {
    await new Promise((resolve) => setTimeout(resolve, 60));
    await expect(1).toBe(2);
  },
};
export const ChangesGlobal = {
  render: () => {
    const [{ theme = 'none' }, updateGlobals] = useGlobals();
    useEffect(() => updateGlobals({ theme: 'dark' }), []);
    return '<p>' + theme + '</p>';
  },
  play: async ({ canvas }) => void (await canvas.findByText('dark')),
};
export const NextStory = {
  render: (_, { globals }) => '<p>' + (globals.theme ?? 'none') + '</p>',
  play: ({ canvas }) => void canvas.getByText('none'),
};
`;

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-updates-'));
  await mkdir(join(dir, 'src'), { recursive: true });
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await symlink(join(import.meta.dir, '../..'), join(dir, 'node_modules/@soroe/soroe'));
  await Bun.write(join(dir, 'src/Updates.stories.js'), STORIES);
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

test('play goes on after the story changed its own args, globals or state', async () => {
  const { results } = await runTests({ cwd: dir, quiet: true, maxWorkers: 1 });
  const seen = Object.fromEntries(
    results.map((r) => [r.id.replace('updates--', ''), r.error?.split('\n')[0] ?? r.play]),
  );
  expect(seen).toEqual({
    controlled: 'passed',
    'fails-after-update': 'the end of play',
    'decorator-state': 'expected 1 to be 2 // Object.is equality',
    'changes-global': 'passed',
    'next-story': 'passed',
  });
});

test('the canvas applies what its own story asks for, and nothing else', () => {
  const done: unknown[] = [];
  const record = (name: string) => async (value: unknown) => {
    done.push([name, value]);
  };
  const controller = {
    current: { entry: { id: 'a--b' } },
    updateArgs: record('args'),
    resetArgs: record('reset'),
    setGlobals: record('globals'),
  } as unknown as Controller;
  const changed = new Set<string>();
  followStoryUpdates(controller, (task) => task(), changed);

  emit(UPDATE_STORY_ARGS, { storyId: 'a--b', updatedArgs: { on: true } });
  emit(UPDATE_STORY_ARGS, { storyId: 'another--one', updatedArgs: { on: true } });
  emit(UPDATE_STORY_ARGS, { storyId: 'a--b' });
  emit(UPDATE_STORY_ARGS);
  emit(RESET_STORY_ARGS, { storyId: 'a--b', argNames: ['on'] });
  emit(RESET_STORY_ARGS, { storyId: 'a--b' });
  emit(RESET_STORY_ARGS, { storyId: 'another--one' });
  emit(UPDATE_GLOBALS, { globals: { theme: 'dark' } });
  emit(UPDATE_GLOBALS, {});
  expect(done).toEqual([
    ['args', { on: true }],
    ['reset', ['on']],
    ['reset', undefined],
    ['globals', { theme: 'dark' }],
  ]);
  expect([...changed]).toEqual(['theme']);
});
