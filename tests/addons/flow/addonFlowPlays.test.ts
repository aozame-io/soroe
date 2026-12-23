/** @soroe/addon-flow: the flow that play functions make (what is a screen, and what an arrow says). */
import { expect, test } from 'bun:test';

import { flowOfPlays, type Play, type Stop } from '../../../packages/addon-flow/src/plays';

const size = { width: 390, height: 300 };
const names = { title: 'Flow', start: 'Start', screen: (n: number) => `Screen ${String(n)}` };

/** `[label, page, fields, ...words]` of each stop. */
const play = (name: string, ...stops: [string, string, string, ...string[]][]): Play => ({
  id: name.toLowerCase(),
  name,
  stops: stops.map(([label, page, fields, ...words], until): Stop => ({
    until,
    label,
    look: { page, fields },
    words,
  })),
});
const drawn = (...plays: Play[]) => {
  const flow = flowOfPlays(plays, size, names);
  const label = new Map(flow?.screens.map((s) => [s.id, s.label]));
  return {
    screens: flow?.screens.map((s) => [s.label, s.stories[0]?.id, s.stories[0]?.until]),
    moves: flow?.moves.map((m) => [label.get(m.source), m.label, label.get(m.target)].join(' > ')),
    scenarios: flow?.scenarios.map((s) => s.label),
  };
};

const wrong = play(
  'Wrong',
  ['', 'form', ''],
  ['userEvent.type(<input>, "a")', 'form', 'a', 'Email: a'],
  ['userEvent.click(<button>)', 'form error', 'a', 'Continue'],
  ['expect(<p>).toBeVisible()', 'form error', 'a'],
);
const right = play(
  'Right',
  ['', 'form', ''],
  ['Contact', 'form', ''],
  ['userEvent.type(<input>, "a@b.c")', 'form', 'a@b.c', 'Email: a@b.c'],
  ['userEvent.click(<button>)', 'loading', '', 'Continue'],
  ['findByText("Thanks")', 'thanks', ''],
  ['expect(<p>).toBeVisible()', 'thanks', ''],
);

test('two plays that start alike become one diagram that branches', () => {
  expect(drawn(wrong, right)).toEqual({
    screens: [
      ['Start', 'wrong', 0],
      ['Wrong', 'wrong', 2],
      // Not the loading page: what the play waited for
      ['Right', 'right', 4],
    ],
    moves: ['Start > Email: a, Continue > Wrong', 'Start > Email: a@b.c, Continue > Right'],
    scenarios: ['Wrong', 'Right'],
  });
});

test('one play has no scenarios to pick', () => {
  expect(drawn(right).scenarios).toEqual([]);
});

test('a play that ends with a filled field ends with a screen; one that comes back makes a loop', () => {
  expect(
    drawn(play('Typed', ['', 'form', ''], ['userEvent.type()', 'form', 'a', 'a'])).moves,
  ).toEqual(['Start > a > Typed']);
  const toggled = play(
    'Toggled',
    ['', 'closed', ''],
    ['userEvent.click(<button>)', 'open', '', 'Open'],
    ['userEvent.click(<button>)', 'closed', '', 'Close'],
  );
  expect(drawn(toggled).moves).toEqual(['Start > Open > Screen 2', 'Screen 2 > Close > Start']);
});

test('an action without words is told by its name', () => {
  const hovered = play('Hovered', ['', 'a', ''], ['userEvent.hover(<a>)', 'a tip', '']);
  expect(drawn(hovered).moves).toEqual(['Start > hover > Hovered']);
});

test('nothing to draw when the page stays as it is, or the story did not render', () => {
  const calls = play('Calls', ['', 'a', ''], ['userEvent.click(<button>)', 'a', '', 'Buy']);
  expect(flowOfPlays([calls, play('Broken')], size, names)).toBeUndefined();
});
