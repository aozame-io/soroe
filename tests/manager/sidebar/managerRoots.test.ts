/** Which top-level titles are section headers, and how `sidebar` options change that at run time. */
import { beforeAll, expect, test } from 'bun:test';

import { setConfig } from '../../../src/ui/manager/registry';
import { flush, setupDom } from '../../support/dom';
import { $$, bootManager, entry, managerConfigScript } from '../../support/managerBoot';
import { BRANCH } from '../../support/sidebar';

setupDom(managerConfigScript({ dev: false }));

const top = (): string[] => $$('[role="tree"] > [aria-level="1"]').map((li) => li.textContent);

beforeAll(async () => {
  await bootManager({
    url: '/?path=/story/intro--basic',
    entries: [
      entry('通常/Button', 'Basic', { id: '通常-button--basic' }),
      entry('Intro', 'Basic', { id: 'intro--basic' }),
    ],
  });
});

test('titles without a group come first, until the roots are shown as folders', async () => {
  expect(top()).toEqual(['Intro', '通常']);
  setConfig({ sidebar: { showRoots: false } });
  await flush();
  expect(top()).toEqual(['通常', 'Intro']);
});

test('collapsedRoots takes the id of a root, in any script', async () => {
  setConfig({ sidebar: { showRoots: true, collapsedRoots: ['通常'] } });
  await flush();
  expect(top()).toEqual(['Intro', '通常']);
  expect($$(BRANCH).map((b) => b.textContent)).not.toContain('Button');
});
