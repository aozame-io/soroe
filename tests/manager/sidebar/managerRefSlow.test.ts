/** A composed catalog that does not answer: the reader's own stories must not wait for it. */
import { expect, test } from 'bun:test';

import { setupDom, waitFor } from '../../support/dom';
import { $$, bootManager, entry, managerConfigScript, path } from '../../support/managerBoot';

setupDom(
  managerConfigScript({ refs: [{ id: 'slow', title: 'Slow', url: 'https://slow.example' }] }),
);

const answered = Promise.withResolvers<undefined>();
const refIndex = (): Response =>
  Response.json({
    v: 5,
    entries: { 'card--basic': { id: 'card--basic', title: 'Card', name: 'Basic', type: 'story' } },
  });

async function late(): Promise<Response> {
  await answered.promise;
  return refIndex();
}

const branches = (): string[] => $$('.soroe-branch').map((b) => b.textContent);

test('the own stories are on screen while a composed catalog has not answered, and it joins later', async () => {
  const booted = bootManager({
    url: '/?path=/story/slow_card--basic',
    entries: [entry('Button', 'Primary')],
    fetchOther: (url) => (url.startsWith('https://slow.example/') ? late() : undefined),
  });
  // far less than a browser waits for a server that never answers
  const inTime = await Promise.race([booted, Bun.sleep(4000)]);
  expect(inTime).toBeDefined();
  expect(branches()).toContain('Button');
  expect(branches()).not.toContain('Slow');
  expect(path()).toBe('/story/button--primary');

  answered.resolve(undefined);
  await waitFor(() => branches().includes('Slow'));
  // the story of the link, as the reader has not moved meanwhile
  expect(path()).toBe('/story/slow_card--basic');
});
