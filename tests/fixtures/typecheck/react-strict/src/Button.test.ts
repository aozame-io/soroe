import { expect, test } from 'bun:test';

import { composeStories } from '@soroe/soroe';

import * as stories from './Button.stories';

const { Primary } = composeStories(stories);

test('the story has its args', () => {
  expect(Primary.args.label).toBe('Button');
});
