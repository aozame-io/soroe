/** Scanning a code: the camera looks until there is one, and the text goes to the app. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { clear, draw, one } from '../../stage';
import { alert, button, fakeCamera, press, until, type FakeCamera } from './fakeCamera';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

type Props = Parameters<typeof ui.CodeScanner>[0];
let fake: FakeCamera;
/** What is before the camera. */
let sight: string[];
let isBroken: boolean;
const looks = mock(() => undefined);
const loadDetector = mock<NonNullable<Props['loadDetector']>>(() => ({
  detect: async () => {
    looks();
    if (isBroken) throw new Error('It does not work');
    return sight.map((rawValue) => ({ rawValue, format: 'qr_code' }));
  },
}));
const onScan = mock<Props['onScan']>(() => undefined);
beforeEach(() => {
  fake = fakeCamera();
  sight = [];
  isBroken = false;
  [looks, loadDetector, onScan].forEach((called) => {
    called.mockClear();
  });
  looks.mockImplementation(() => undefined);
});
afterEach(async () => {
  clear();
  await flush(60);
  fake.restore();
});

const show = (props: Partial<Props> = {}): void =>
  draw(ui.CodeScanner, { label: 'Ticket', onScan, loadDetector, ...props });

describe('a scan', () => {
  test('ends with the first code: the app has it, the camera is off and it is said', async () => {
    show();
    await press('Scan a code');
    await waitFor(() => looks.mock.calls.length > 1);
    expect(one('[role="group"]').textContent).toContain('Hold the code inside the frame');
    expect(loadDetector).toHaveBeenCalledWith([
      'qr_code',
      'ean_13',
      'ean_8',
      'upc_a',
      'upc_e',
      'code_128',
    ]);
    sight = ['https://example.com/t/42'];
    const start = await until(() => button('Scan a code'));
    expect(onScan.mock.calls).toEqual([[{ text: 'https://example.com/t/42', kind: 'qr_code' }]]);
    expect(fake.open()).toBe(0);
    expect(one('[role="status"]').textContent).toBe('Read: https://example.com/t/42');
    await waitFor(() => document.activeElement === start);
  });
  test('goes on with continuous, and counts a code that stays in sight once', async () => {
    sight = ['a'];
    show({ continuous: true });
    await press('Scan a code');
    await waitFor(() => onScan.mock.calls.length === 1);
    const { length } = looks.mock.calls;
    await waitFor(() => looks.mock.calls.length > length + 2);
    expect(onScan).toHaveBeenCalledTimes(1);
    sight = ['b'];
    await waitFor(() => onScan.mock.calls.length === 2);
    expect(fake.open()).toBe(1);
  });
  test('counts two codes side by side once each, whichever of them is nearer to the middle', async () => {
    sight = ['a', 'b'];
    looks.mockImplementation(() => {
      sight.reverse();
    });
    show({ continuous: true });
    await press('Scan a code');
    await waitFor(() => looks.mock.calls.length > 8);
    expect(onScan.mock.calls.map(([{ text }]) => text).toSorted()).toEqual(['a', 'b']);
  });
  test('ends with Cancel, and nothing is looked at after that', async () => {
    show({ autoStart: true, hint: 'It is on the back of the card' });
    await press('Cancel');
    await until(() => button('Scan a code'));
    const { length } = looks.mock.calls;
    sight = ['late'];
    await flush(200);
    expect(looks.mock.calls.length).toBeLessThanOrEqual(length + 1);
    expect(onScan).not.toHaveBeenCalled();
    expect(fake.open()).toBe(0);
  });
});

describe('when nothing can be read', () => {
  test('nobody is asked for a camera', async () => {
    const onError = mock(() => undefined);
    show({ loadDetector: undefined, onError });
    await press('Scan a code');
    expect(await alert()).toStartWith('Codes cannot be read in this browser.');
    expect(onError).toHaveBeenCalledWith('noReader');
    expect(fake.asked).toEqual([]);
  });
  test('because the reader did not load, or fails each time, the camera is let go of', async () => {
    show({
      loadDetector: () => Promise.reject(new Error('offline')),
      errors: { noReader: 'Type the number.' },
    });
    await press('Scan a code');
    expect(await alert()).toBe('Type the number.');
    expect(fake.open()).toBe(0);
    clear();
    isBroken = true;
    show();
    await press('Scan a code');
    expect(await alert()).toStartWith('Codes cannot be read');
    expect(looks).toHaveBeenCalledTimes(5);
    expect(fake.open()).toBe(0);
  });
  test('because the camera is refused, that is the reason', async () => {
    fake.refusal = 'NotAllowedError';
    show();
    await press('Scan a code');
    expect(await alert()).toStartWith('The camera is not allowed.');
  });
});
