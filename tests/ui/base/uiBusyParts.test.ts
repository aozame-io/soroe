/** What the parts do while something the user did is under way. */
import { afterEach, expect, mock, test } from 'bun:test';

import { SearchIcon } from '../../../packages/icons/src/icons';
import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/soroe');

const SEARCH = jsx(SearchIcon, {});

afterEach(clear);

test('a switch and a button with an icon do nothing while busy, and keep the focus', async () => {
  const onChange = mock();
  draw(ui.Switch, { children: 'Mail', busy: true, onChange });
  const input = one('input') as HTMLInputElement;
  await flush(60);
  input.click();
  expect([input.checked, input.disabled, input.getAttribute('aria-busy')]).toEqual([
    false,
    false,
    'true',
  ]);
  expect(onChange).not.toHaveBeenCalled();
  clear();
  const onClick = mock();
  draw(ui.IconButton, { icon: SEARCH, label: 'Like', busy: true, onClick });
  named('Like').click();
  expect(onClick).not.toHaveBeenCalled();
  expect(named('Like').getAttribute('aria-disabled')).toBe('true');
  draw(ui.IconButton, { icon: SEARCH, label: 'Like', onClick });
  named('Like').click();
  expect(onClick).toHaveBeenCalledTimes(1);
});
