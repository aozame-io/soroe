import { describe, expect, test } from 'bun:test';

import { type Clip, play, recordingPage } from '../../e2e/recordingPage';
import { setupDom } from '../support/dom';

const clip = (title: string, failed = false): Clip => ({
  group: 'manager（dev）',
  title,
  failed,
  src: `${title}.webm`,
});

/** ページを置いて、書き込まれた一覧で動かす。ブラウザーと同じく、最初の `</script>` までをスクリプトとする */
function open(clips: Clip[]): void {
  const page = recordingPage(clips);
  document.body.innerHTML = page.slice(page.indexOf('<main>'), page.indexOf('<script>'));
  const script = /<script>(.*?)<\/script\b[^>]*>/isu.exec(page)?.[1] ?? '';
  const written = script.slice(script.lastIndexOf(')([') + 2, script.lastIndexOf(');'));
  expect(JSON.parse(written)).toEqual(clips);
  play(clips);
}

const playing = (): string | undefined =>
  document.querySelector('[aria-current]')?.textContent ?? undefined;
const end = (): void => {
  document.querySelector('video')?.dispatchEvent(new Event('ended'));
};

describe('the page that plays the E2E recordings', () => {
  setupDom();

  test('plays the first recording, then the next one when it ends', () => {
    open([clip('a'), clip('b')]);
    expect(playing()).toBe('a');
    end();
    expect(playing()).toBe('b');
    expect(document.querySelector('video')?.getAttribute('src')).toBe('b.webm');
    end();
    expect(playing()).toBe('b');
  });

  test('goes to any recording: from the list, and with the buttons', () => {
    open([clip('a'), clip('b'), clip('c')]);
    const press = (selector: string): void => {
      document.querySelector<HTMLElement>(selector)?.click();
    };
    press('nav button:last-child');
    expect(playing()).toBe('c');
    press('#previous');
    expect(playing()).toBe('b');
    press('#next');
    expect(playing()).toBe('c');
  });

  test('keeps the chosen speed for the next recordings', () => {
    open([clip('a'), clip('b')]);
    const video = document.querySelector('video');
    const speed = document.querySelector('select');
    if (speed) speed.value = '2';
    speed?.dispatchEvent(new Event('change'));
    expect(video?.playbackRate).toBe(2);
    if (video) video.playbackRate = 1;
    end();
    expect(video?.playbackRate).toBe(2);
  });

  test('passes over a recording that cannot be read', () => {
    open([clip('a'), clip('b')]);
    document.querySelector('video')?.dispatchEvent(new Event('error'));
    expect(playing()).toBe('b');
  });

  test('goes through the failed ones only, when asked', () => {
    open([clip('a'), clip('b', true), clip('c'), clip('d', true)]);
    const box = document.querySelector('input');
    if (box) box.checked = true;
    box?.dispatchEvent(new Event('change'));
    expect(playing()).toBe('✗ 失敗: b');
    end();
    expect(playing()).toBe('✗ 失敗: d');
  });

  test('keeps working with a title that holds HTML', () => {
    open([clip('</script><b>x</b>')]);
    expect(playing()).toBe('</script><b>x</b>');
  });

  test('says so when there is nothing to play', () => {
    open([]);
    expect(document.querySelector('h1')?.textContent).toBe('録画はありません');
  });
});
