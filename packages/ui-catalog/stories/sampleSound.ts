import { range } from './range';
/** A short tune made here from sine waves, so that the stories of the players carry no sound file. */

const RATE = 11_025;
/** Notes of a scale in Hz, and the order they are played in: half a second each, 12 seconds in all. */
const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25];
const TUNES: readonly (readonly number[])[] = [
  [0, 2, 3, 5, 4, 3, 2, 0, 1, 2, 3, 2, 1, 0, 2, 3, 5, 4, 5, 3, 2, 1, 0, 0],
  [5, 4, 3, 2, 3, 4, 5, 5, 3, 2, 1, 0, 1, 2, 3, 3],
  [0, 0, 3, 3, 4, 4, 3, 2, 2, 1, 1, 0, 3, 3, 2, 2, 1, 1, 0, 0],
  [2, 3, 5, 3, 2, 0, 2, 3, 5, 4, 3, 2],
];
const NOTE_SECONDS = 0.5;

function wav(samples: Int16Array<ArrayBuffer>): Blob {
  const header = new DataView(new ArrayBuffer(44));
  const text = (at: number, value: string): void => {
    range(0, value.length).forEach((i) => {
      header.setUint8(at + i, value.codePointAt(i) ?? 0);
    });
  };
  text(0, 'RIFF');
  header.setUint32(4, 36 + samples.byteLength, true);
  text(8, 'WAVEfmt ');
  header.setUint32(16, 16, true);
  // PCM, one channel, 16 bits
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, RATE, true);
  header.setUint32(28, RATE * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  text(36, 'data');
  header.setUint32(40, samples.byteLength, true);
  return new Blob([header, samples], { type: 'audio/wav' });
}

const urls = new Map<number, string>();

/** The address of one of the tunes, made on the first call. Each is 6 to 12 seconds long. */
export function sampleSound(tune = 0): string {
  const known = urls.get(tune);
  if (known !== undefined) return known;
  const notes = TUNES[tune % TUNES.length] ?? [];
  const perNote = RATE * NOTE_SECONDS;
  const samples = new Int16Array(notes.length * perNote);
  notes.forEach((note, n) => {
    const hz = NOTES[note] ?? 0;
    // oxlint-disable-next-line no-restricted-syntax -- one step for each sample of the sound, tens of thousands
    for (let i = 0; i < perNote; i += 1) {
      const t = i / RATE;
      // Each note fades out, with a quiet octave above it
      const loud = Math.exp(-4 * t) * 0.5;
      const wave = Math.sin(2 * Math.PI * hz * t) + 0.3 * Math.sin(4 * Math.PI * hz * t);
      samples[n * perNote + i] = Math.round(wave * loud * 20_000);
    }
  });
  const url = URL.createObjectURL(wav(samples));
  urls.set(tune, url);
  return url;
}

/** How long a tune is, in seconds. */
export const sampleSeconds = (tune: number): number =>
  (TUNES[tune % TUNES.length]?.length ?? 0) * NOTE_SECONDS;

const COVERS: readonly (readonly [string, string, string])[] = [
  ['#1f3a5f', '#f2a65a', '#f7e3c4'],
  ['#5b2a86', '#7de2d1', '#fffd82'],
  ['#0b6e4f', '#f6ae2d', '#f26419'],
  ['#2b2d42', '#ef233c', '#edf2f4'],
];

/** A cover drawn here from three colors: a sun over two hills. */
export function sampleCover(n: number): string {
  const [sky, sun, hill] = COVERS[n % COVERS.length] ?? ['#444', '#bbb', '#eee'];
  const at = 60 + (n % 3) * 40;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">` +
    `<rect width="200" height="200" fill="${sky}"/>` +
    `<circle cx="${String(at)}" cy="80" r="38" fill="${sun}"/>` +
    `<path d="M0 150q50-60 100-10t100-20v80H0z" fill="${hill}" opacity=".9"/>` +
    `<path d="M0 175q60-40 120-5t80-15v45H0z" fill="${sun}" opacity=".55"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
