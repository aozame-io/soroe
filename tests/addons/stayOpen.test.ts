/** A toolbar menu drawn anew while it is open (happy-dom). */
import { expect, test } from 'bun:test';

import { createStayOpen } from '../../src/ui/addons/stayOpen';
import { setupDom } from '../support/dom';

setupDom();

const drawn = (): HTMLDetailsElement => {
  const menu = document.createElement('details');
  menu.innerHTML = '<summary>Menu</summary><div>List</div>';
  return menu;
};

test('the new list is there at once, and comes in again after the menu was closed', () => {
  const stayOpen = createStayOpen();
  const first = drawn();
  stayOpen(first);
  first.open = true;
  const second = drawn();
  stayOpen(second);
  const list = second.querySelector('div');
  second.dispatchEvent(new Event('toggle'));
  expect(second.open).toBe(true);
  expect(list?.style.transition).toBe('none');
  second.open = false;
  second.dispatchEvent(new Event('toggle'));
  expect(list?.style.transition).toBe('');
});
