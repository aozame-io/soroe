import { expect, test } from 'bun:test';

import { action, actions } from '../../src/actions';

test("action(name) is a named spy, as Storybook's storybook/actions handler", () => {
  const onDrop = action('drop');
  onDrop('file.png');
  expect(onDrop.getMockName()).toBe('drop');
  expect(onDrop.mock.calls).toEqual([['file.png']]);
});

test('actions() takes names or a { handler: name } map', () => {
  const byName = actions('onOpen', 'onClose');
  expect(Object.keys(byName)).toEqual(['onOpen', 'onClose']);
  expect(byName['onOpen']?.getMockName()).toBe('onOpen');
  expect(actions({ onClick: 'clicked' })['onClick']?.getMockName()).toBe('clicked');
});
