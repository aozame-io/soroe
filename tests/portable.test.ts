import { expect, test } from 'bun:test';

import { renderToStaticMarkup } from 'react-dom/server';

import * as ButtonStories from '../examples/react/src/components/Button.stories';
import { composeStories } from '../src/portable';
import { defaultRender } from '../src/renderers/react';

const { Primary, Danger, AllVariants } = composeStories(ButtonStories, { defaultRender });

test('composed stories render with merged args', () => {
  expect(Primary.args.label).toBe('Button');
  expect(renderToStaticMarkup(Primary() as any)).toContain('acme-btn--primary');
  expect(renderToStaticMarkup(Danger() as any)).toContain('>Delete</button>');
  expect(renderToStaticMarkup(Primary({ label: 'Override' }) as any)).toContain('Override');
  expect((renderToStaticMarkup(AllVariants() as any).match(/<button/g) ?? []).length).toBe(4);
});

test('fn() spies record calls', () => {
  const onClick = Primary.args.onClick;
  onClick('x');
  expect(onClick.mock.calls).toEqual([['x']]);
});
