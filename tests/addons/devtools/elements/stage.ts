/** A story with the canvas half of the Elements panel at work on it (happy-dom), for its tests. */
import { afterEach, beforeAll, beforeEach } from 'bun:test';

import type { StoryContext } from '../../../../src/shared/types';
import { createSession, type Session } from '../../../../src/ui/addons/devtools/elements/session';
import type {
  ElementsAction,
  ElementsView,
  HtmlNode,
  StyleRule,
} from '../../../../src/ui/addons/devtools/shared';
import { flush, setupDom } from '../../../support/dom';
import { css, installCssom, sheetOf, useSheets } from './cssom';

setupDom('<div id="storybook-root"></div>');
beforeAll(() => {
  installCssom();
  Object.assign(document, { elementFromPoint: () => stage.under });
});

export const WAIT = 90;
type Stage = {
  session: Session;
  /** What is at the pointer. */
  under: Element | null;
  views: ElementsView[];
  /** The HTML that was sent. */
  asked: [node: string, html: string][];
  /** How often the session said that it follows the pointer, or no longer does. */
  pins: number;
};
/** Made anew for each test. */
export const stage = {} as Stage;

export const rootOf = (): Element => {
  const root = document.querySelector('#storybook-root');
  if (root === null) throw new Error('no root');
  return root;
};
const story = (name: string): StoryContext =>
  ({ id: `list--${name}`, title: 'List', name }) as unknown as StoryContext;
export const HTML =
  '<ul class="list" title="t"><li id="one">a <b>bold</b></li><li id="two" style="color: red">b</li></ul>';
export const draw = (name = 'Basic', html = HTML): void => {
  rootOf().innerHTML = html;
  stage.session.rendered(story(name));
};
export const el = (selector: string): HTMLElement => {
  const found = document.querySelector(selector);
  if (!(found instanceof HTMLElement)) throw new Error(`no ${selector}`);
  return found;
};
export const view = async (): Promise<ElementsView> => {
  await flush(WAIT);
  const last = stage.views.at(-1);
  if (last === undefined) throw new Error('nothing was sent');
  return last;
};
export const everyNode = (nodes: readonly HtmlNode[]): HtmlNode[] =>
  nodes.flatMap((node) => [node, ...everyNode(node.children ?? [])]);
export const nodeOf = async (title: string): Promise<string> => {
  const { nodes } = await view();
  const found = everyNode(nodes).find((node) => node.title.startsWith(title));
  if (found === undefined) throw new Error(`no line ${title}`);
  return found.id;
};
export const act = async (action: ElementsAction): Promise<ElementsView> => {
  stage.session.act(action);
  return view();
};
export const select = async (title: string): Promise<ElementsView> =>
  act({ type: 'select', node: await nodeOf(title) });
export const ruleOf = ({ selected }: ElementsView, selector?: string): StyleRule => {
  const found = selected?.rules.find((rule) => rule.selector === selector);
  if (found === undefined) throw new Error(`no rule ${selector ?? 'style'}`);
  return found;
};
export const setStyle = async (rule: string, prop: string, value: string): Promise<ElementsView> =>
  act({ type: 'setStyle', rule, prop, value });

export const editIds = (): string[] => stage.views.at(-1)?.edits.map(({ id }) => id) ?? [];

beforeEach(() => {
  Object.assign(stage, { under: null, views: [], asked: [], pins: 0 });
  const sheet = sheetOf(
    [
      css.rule(':root', '--ink: navy; --other: 1px; --deep: var(--ink)'),
      css.rule('ul', 'color: var(--deep); margin: 1px; padding: 2px'),
      css.rule('li', 'color: green; padding: 1px 2px'),
      css.rule('#two', 'padding: 0px; color: blue !important'),
    ],
    { href: 'http://localhost/list.css' },
  );
  useSheets([sheet]);
  stage.session = createSession({
    matchMedia: () => ({ matches: true }),
    send: (sent) => {
      stage.views.push(sent);
    },
    sendHtml: (...sent) => {
      stage.asked.push(sent);
    },
    onPinned: () => {
      stage.pins += 1;
    },
  });
  draw();
  stage.session.watch(true);
});
afterEach(() => {
  stage.session.act({ type: 'clear' });
  stage.session.watch(false);
  stage.session.leave();
});
