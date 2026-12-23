/** A short tune made here from sine waves, so that the stories of the players carry no sound file. */

const RATE = 11_025;
/** Notes of a scale in Hz, and the order they are played in: half a second each, 12 seconds in all. */
const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25];
const TUNE = [0, 2, 3, 5, 4, 3, 2, 0, 1, 2, 3, 2, 1, 0, 2, 3, 5, 4, 5, 3, 2, 1, 0, 0];
const NOTE_SECONDS = 0.5;

function wav(samples: Int16Array<ArrayBuffer>): Blob {
  const header = new DataView(new ArrayBuffer(44));
  const text = (at: number, value: string): void => {
    for (let i = 0; i < value.length; i += 1) header.setUint8(at + i, value.codePointAt(i) ?? 0);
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

let url: string | undefined;

/** The address of the tune, made on the first call. */
export function sampleSound(): string {
  if (url !== undefined) return url;
  const perNote = RATE * NOTE_SECONDS;
  const samples = new Int16Array(TUNE.length * perNote);
  for (const [n, note] of TUNE.entries()) {
    const hz = NOTES[note] ?? 0;
    for (let i = 0; i < perNote; i += 1) {
      const t = i / RATE;
      // Each note fades out, with a quiet octave above it
      const loud = Math.exp(-4 * t) * 0.5;
      const wave = Math.sin(2 * Math.PI * hz * t) + 0.3 * Math.sin(4 * Math.PI * hz * t);
      samples[n * perNote + i] = Math.round(wave * loud * 20_000);
    }
  }
  url = URL.createObjectURL(wav(samples));
  return url;
}
