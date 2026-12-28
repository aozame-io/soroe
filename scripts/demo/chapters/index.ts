/**
 * デモの台本。1 章で 1 つの機能を、字幕と操作で見せる。題材はショーケース（examples/showcase）。
 *
 * 章を足すときは、見せる相手のファイルに 1 つ書くだけでよい。字幕（`say`）は「これから何をするか」を先に言い、
 * そのあとで手を動かす。画面の言葉は言語で変わるので、ボタンは英語の文言（`tool`・`button`）で指す
 * （scripts/screenshots/ui.ts）。npm に出していないアドオンは見せない。
 */
import { BASICS } from './basics';
import { DESIGNER } from './designer';
import { DEVELOPER } from './developer';
import { REVIEWER } from './reviewer';

export { PEOPLE, type Chapter } from './chapter';

export const CHAPTERS = [...BASICS, ...DESIGNER, ...REVIEWER, ...DEVELOPER];
