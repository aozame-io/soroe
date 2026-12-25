/** 録画を続けて再生するページ（recording.ts が書く）。ファイルを直接開いても動くように、1 枚で閉じる。 */
export type Clip = {
  /** 一覧の見出し（spec の名前） */
  group: string;
  title: string;
  failed: boolean;
  /** ページから見た動画の場所 */
  src: string;
};

/** ブラウザーの中で動く。文字列にして埋めるので、外のものを使わない */
export function play(clips: Clip[]): void {
  const video = document.querySelector('video');
  const now = document.querySelector('h1');
  const list = document.querySelector('nav');
  const speed = document.querySelector('select');
  const failedOnly = document.querySelector('input');
  if (!video || !now || !list || !speed || !failedOnly) return;
  let current = -1;

  const buttons = clips.map((clip, i) => {
    if (clip.group !== clips[i - 1]?.group) {
      const heading = document.createElement('h2');
      heading.textContent = clip.group;
      list.append(heading);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `${clip.failed ? '✗ 失敗: ' : ''}${clip.title}`;
    button.addEventListener('click', () => {
      show(i);
    });
    list.append(button);
    return button;
  });

  function show(i: number): void {
    const clip = clips[i];
    if (!clip || !video || !now || !speed) return;
    buttons[current]?.removeAttribute('aria-current');
    current = i;
    buttons[i]?.setAttribute('aria-current', 'true');
    buttons[i]?.scrollIntoView({ block: 'nearest' });
    now.textContent = `${String(i + 1)} / ${String(clips.length)}　${clip.group} › ${clip.title}`;
    video.src = clip.src;
    video.playbackRate = Number(speed.value);
    video.autoplay = true;
  }

  const next = (step: 1 | -1): void => {
    let i = current + step;
    // oxlint-disable-next-line no-restricted-syntax -- 落ちた録画に当たるまで、前にも後ろにも飛ばしていく
    while (failedOnly.checked && clips[i]?.failed === false) i += step;
    show(i);
  };

  video.addEventListener('ended', () => {
    next(1);
  });
  // 読めない動画で止まらずに、次へ進む
  video.addEventListener('error', () => {
    next(1);
  });
  speed.addEventListener('change', () => {
    video.playbackRate = Number(speed.value);
  });
  failedOnly.addEventListener('change', () => {
    document.body.classList.toggle('failed-only', failedOnly.checked);
    buttons.forEach((button, i) => {
      button.hidden = failedOnly.checked && clips[i]?.failed === false;
    });
    if (failedOnly.checked && clips[current]?.failed === false) {
      show(clips.findIndex((clip) => clip.failed));
    }
  });
  document.querySelector('#previous')?.addEventListener('click', () => {
    next(-1);
  });
  document.querySelector('#next')?.addEventListener('click', () => {
    next(1);
  });
  if (clips.length === 0) now.textContent = '録画はありません';
  show(0);
}

export function recordingPage(clips: Clip[]): string {
  // 題の中の `</script>` で、スクリプトが途中で終わらないようにする
  const data = JSON.stringify(clips).replaceAll('<', String.raw`\u003c`);
  return `<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>E2E の録画</title>
<style>
  :root { color-scheme: light dark; font-family: system-ui, sans-serif; }
  body { margin: 0; display: grid; grid-template-columns: 1fr 22rem; height: 100vh; }
  main { padding: 1rem; display: flex; flex-direction: column; gap: 0.75rem; min-width: 0; }
  h1 { font-size: 1rem; margin: 0; }
  video { width: 100%; min-height: 0; flex: 1; background: #000; }
  form { display: flex; gap: 1rem; align-items: center; }
  nav { overflow: auto; padding: 0 1rem 1rem; border-inline-start: 1px solid GrayText; }
  h2 { font-size: 0.875rem; margin: 1rem 0 0.25rem; }
  .failed-only h2 { display: none; }
  nav button { display: block; width: 100%; text-align: start; font: inherit; font-size: 0.875rem;
    padding: 0.375rem 0.5rem; border: 0; border-radius: 0.25rem; background: none; color: inherit; cursor: pointer; }
  nav button[hidden] { display: none; }
  nav button:hover { text-decoration: underline; }
  nav button[aria-current] { background: Highlight; color: HighlightText; }
</style>
<main>
  <h1></h1>
  <video controls muted playsinline></video>
  <form>
    <button type="button" id="previous">前へ</button>
    <button type="button" id="next">次へ</button>
    <label>速さ <select><option value="0.5">0.5 倍</option><option value="1" selected>1 倍</option><option value="2">2 倍</option><option value="4">4 倍</option></select></label>
    <label><input type="checkbox"> 失敗だけ</label>
  </form>
</main>
<nav aria-label="録画の一覧"></nav>
<script>(${play.toString()})(${data});</script>
</html>
`;
}
