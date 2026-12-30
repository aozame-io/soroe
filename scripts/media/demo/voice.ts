/** デモの字幕を読み上げる声（日本語だけ）。声を作る仕組みは @aozame/dev-tools/film。字幕は外に送らない。 */
import { loadVoice, type Voice } from '@aozame/dev-tools/film';

const VOICES = ['mio', 'yamato'] as const;
type VoiceName = (typeof VOICES)[number];

export const isVoice = (value: string): value is VoiceName =>
  VOICES.some((voice) => voice === value);

/** そのままだと読み間違える言葉。`'` は声が下がる所 */
const READINGS = [
  // 「Soroe とは」を「ソロオトワ」と読む。「ソ」だけを高く読む
  ['Soroe', "ソ'ロエ"],
  ['1手', "ヒト'テ"],
  ['1つ', "ヒト'ツ"],
  // 「開いて」を「アライテ」と読む
  ['開い', 'ヒライ'],
  // 「描いて」を「エカイテ」と読む
  ['描い', 'カイ'],
] as const;

/** 声を用意する。モデル（約 10 MB）は、初めて使うときに Hugging Face から取る */
export async function loadDemoVoice(voice: VoiceName): Promise<Voice> {
  try {
    return await loadVoice({ voice, readings: READINGS });
  } catch (error) {
    throw new Error('声を用意できない。声なしで見るなら --voice none', { cause: error });
  }
}
