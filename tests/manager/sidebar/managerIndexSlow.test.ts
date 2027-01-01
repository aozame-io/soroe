/** The list of stories has not come yet: the sidebar must not say that there are none. */
import { expect, test } from 'bun:test';

import { flush, setupDom } from '../../support/dom';
import { $, $$, bootManager, entry, managerConfigScript } from '../../support/managerBoot';
import { BRANCH } from '../../support/sidebar';

setupDom(managerConfigScript({}));

const answered = Promise.withResolvers<undefined>();
const primary = entry('Button', 'Primary');

async function late(): Promise<Response> {
  await answered.promise;
  return Response.json({ v: 5, entries: { [primary.id]: primary } });
}

test('nothing is said about missing stories before the index has come', async () => {
  const booted = bootManager({
    url: '/',
    entries: [],
    fetchOther: (url) => (url.endsWith('index.json') ? late() : undefined),
    // An addon draws the sidebar again while the catalog loads, as the review of the showcase does
    register: (api) => {
      void api.resetStatusFilters();
    },
  });
  await flush();
  expect($('.soroe-sidebar-body').textContent).toBe('');

  answered.resolve(undefined);
  await booted;
  expect($$(BRANCH).map((b) => b.textContent)).toContain('Button');
});
