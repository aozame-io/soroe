/** Whom the map names. */
import { describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { creditsOf, givenCredits, OPENSTREETMAP, readCredits } from '../src/credits';

setupDom();

const tiles = 'https://example.com/{z}/{x}/{y}.png';

describe('somebody is always named', () => {
  test('OpenStreetMap, when nobody else is', () => {
    expect(creditsOf([], [])).toEqual([OPENSTREETMAP]);
    expect(creditsOf(givenCredits({ tiles }), [])).toEqual([OPENSTREETMAP]);
    // Taking the credit away takes nothing away
    expect(creditsOf(givenCredits({ tiles, credit: [] }), [])).toEqual([OPENSTREETMAP]);
    expect(creditsOf(givenCredits({ tiles, credit: { text: ' ' } }), [])).toEqual([OPENSTREETMAP]);
  });

  test('the app first, then the data, each once', () => {
    const own = givenCredits({ tiles, credit: { text: 'City of Kyoto' } });
    const data = [{ text: 'City of Kyoto' }, OPENSTREETMAP];
    expect(creditsOf(own, data)).toEqual([{ text: 'City of Kyoto' }, OPENSTREETMAP]);
  });

  test('an address that would run something is no link', () => {
    // oxlint-disable-next-line no-script-url -- what must not become a link
    expect(creditsOf([{ text: 'A', href: 'javascript:alert(1)' }], [])).toEqual([{ text: 'A' }]);
  });
});

describe('the credits a style writes as HTML', () => {
  test.each<[string, unknown[]]>([
    [
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      [
        { text: '© OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
        { text: 'contributors' },
      ],
    ],
    [
      '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://openmaptiles.org/">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      [
        { text: 'OpenFreeMap', href: 'https://openfreemap.org' },
        { text: '© OpenMapTiles', href: 'https://openmaptiles.org/' },
        { text: 'Data from' },
        { text: 'OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
      ],
    ],
    ['国土地理院', [{ text: '国土地理院' }]],
    [
      '<a href="https://a.example/">A</a> | <a>B</a>',
      [{ text: 'A', href: 'https://a.example/' }, { text: 'B' }],
    ],
    ['', []],
  ])('%s', (html, credits) => {
    expect(readCredits(html)).toEqual(credits as ReturnType<typeof readCredits>);
  });

  test('only texts and links are taken from it', () => {
    const html =
      '<img src=x onerror="globalThis.ran = 1"><script>globalThis.ran = 1</script><style>a{}</style><a href="javascript:ran=1"><b>Tiles</b></a><!-- no -->';
    expect(readCredits(html)).toEqual([{ text: 'Tiles' }]);
    expect(Reflect.has(globalThis, 'ran')).toBe(false);
  });
});
