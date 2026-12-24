export type VideoAction =
  | { kind: 'toggle' | 'mute' | 'fullscreen' | 'captions' | 'theater' | 'pip' }
  | { kind: 'skip'; by: number }
  | { kind: 'volume'; by: number }
  | { kind: 'part'; of: number }
  | { kind: 'rate'; by: 1 | -1 };

export type KeyPlace = {
  /** In a text field: no key is taken. */
  typing: boolean;
  /** On a slider or in a menu, which use the arrows, Home, End and the digits themselves. */
  widget: boolean;
  /** On a button, which Space presses. */
  button: boolean;
};

const LETTERS: Readonly<Record<string, VideoAction>> = {
  k: { kind: 'toggle' },
  m: { kind: 'mute' },
  f: { kind: 'fullscreen' },
  c: { kind: 'captions' },
  t: { kind: 'theater' },
  i: { kind: 'pip' },
};

/** Where a key came from, by the element that had the focus. */
export function placeOf(target: EventTarget | null): KeyPlace {
  if (!(target instanceof Element)) return { typing: false, widget: false, button: false };
  const range = target.matches('input[type="range"]');
  return {
    typing: !range && target.closest('input, textarea, select, [contenteditable="true"]') !== null,
    widget: range || target.closest('[role="menu"], [role="slider"]') !== null,
    button: target.closest('button, summary, a[href]') !== null,
  };
}

/**
 * What a key does in a video player. The keys are the ones people know from video sites: Space or K
 * plays and pauses, J and L go back and on, the arrows go 5 seconds or change the volume, M mutes,
 * F is full screen, C the captions, T the theater view, I the small window, a digit goes to that
 * tenth, and `<` and `>` change the speed.
 */
export function actionOf(key: string, place: KeyPlace, skip: number): VideoAction | undefined {
  if (place.typing) return undefined;
  const letter = LETTERS[key.toLowerCase()];
  if (letter !== undefined) return letter;
  if (key === 'j' || key === 'J') return { kind: 'skip', by: -skip };
  if (key === 'l' || key === 'L') return { kind: 'skip', by: skip };
  if (key === '<') return { kind: 'rate', by: -1 };
  if (key === '>') return { kind: 'rate', by: 1 };
  if (key === ' ') return place.button || place.widget ? undefined : { kind: 'toggle' };
  if (place.widget) return undefined;
  if (key === 'ArrowLeft') return { kind: 'skip', by: -5 };
  if (key === 'ArrowRight') return { kind: 'skip', by: 5 };
  if (key === 'ArrowUp') return { kind: 'volume', by: 0.05 };
  if (key === 'ArrowDown') return { kind: 'volume', by: -0.05 };
  if (/^\d$/u.test(key)) return { kind: 'part', of: Number(key) / 10 };
  return undefined;
}

/** The speed one step from this one in the list, staying at its ends. */
export function rateFrom(rates: readonly number[], now: number, by: 1 | -1): number {
  const sorted = [...rates].toSorted((a, b) => a - b);
  const at = sorted.findIndex((rate) => rate >= now);
  const from = at === -1 ? sorted.length - 1 : at;
  const exact = sorted[from] === now;
  const to = by === 1 ? (exact ? from + 1 : from) : from - 1;
  return sorted[Math.min(Math.max(to, 0), sorted.length - 1)] ?? now;
}

/** The format of a video file by its type or its name, to tell the person what could not be played: `WebM`. */
export function formatOf(source: { src: string; type?: string | undefined }): string {
  const fromType = /^video\/([\w.+-]+)/u.exec(source.type ?? '')?.[1];
  const fromName = /\.([a-z0-9]+)(?:[?#]|$)/iu.exec(source.src)?.[1];
  const name = (fromType ?? fromName ?? '').toLowerCase();
  const known: Readonly<Record<string, string>> = {
    mp4: 'MP4',
    m4v: 'MP4',
    webm: 'WebM',
    ogg: 'Ogg',
    ogv: 'Ogg',
    quicktime: 'QuickTime',
    mov: 'QuickTime',
    'x-matroska': 'Matroska',
    mkv: 'Matroska',
    'x-msvideo': 'AVI',
    avi: 'AVI',
    'x-ms-wmv': 'WMV',
    wmv: 'WMV',
    'x-flv': 'FLV',
    flv: 'FLV',
    mp2t: 'MPEG-TS',
    ts: 'MPEG-TS',
    mpeg: 'MPEG',
    mpg: 'MPEG',
    '3gpp': '3GP',
    '3gp': '3GP',
    'x-mpegurl': 'HLS',
    m3u8: 'HLS',
    'dash+xml': 'DASH',
    mpd: 'DASH',
  };
  return known[name] ?? name.toUpperCase();
}
