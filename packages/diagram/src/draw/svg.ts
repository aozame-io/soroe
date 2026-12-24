/** A page as an SVG file, which every program that shows pictures can open. */
import { grow } from '../canvas/geometry';
import { mark, svgText, tidy } from '../canvas/marks';
import { writeDrawio } from '../file/write';
import type { Diagram, Page } from '../model';
import { darkOf, isDarkPage } from './dark';
import { FLOW_STYLE } from './flow';
import type { Formulas } from './formulas';
import { sceneOf } from './scene';
import { guessed, measureOn, measuring, withFormulas, type Measure } from './text';
import { boundsWithTexts } from './textBounds';

export type SvgOptions = {
  /** Which page, from 0. Left out, the first. */
  readonly page?: number | undefined;
  /** The space around the drawing. */
  readonly margin?: number | undefined;
  /** A color behind it. Left out, that of the page, and else nothing. */
  readonly background?: string | undefined;
  /** `dark` for a picture on a dark page: the paper becomes dark, and each color gets one that stands out from it as much. Left out, `light`. */
  readonly theme?: 'light' | 'dark' | undefined;
  /** Puts the drawing itself into the file as well (`.drawio.svg`), so that it can be opened again and edited. */
  readonly embed?: boolean | undefined;
  /** How wide a text is. Left out, the browser is asked; where there is none, it is guessed. */
  readonly measure?: Measure | undefined;
  /** What draws the formulas in the texts: `await mathjax()` from `@soroe/diagram/math`. Left out, they stay as they are written. */
  readonly formulas?: Formulas | undefined;
};

/** The color of the page. White has none: a picture is put on something white or dark itself. */
const paperOf = ({ background }: Page, colors: 'light' | 'dark'): string | undefined =>
  background === undefined || colors === 'light' ? background : darkOf(background);

/** The drawing as the text of an SVG file, as large as what is on the page. */
export function drawSvg(diagram: Diagram, options: SvgOptions = {}): string {
  const page = diagram.pages[options.page ?? 0];
  if (page === undefined) throw new RangeError('the drawing has no such page');
  const letters =
    options.measure ?? (typeof document === 'undefined' ? guessed : measuring(document));
  const measure = measureOn(page, withFormulas(letters, options.formulas ?? letters.formulas));
  const colors = options.theme === 'dark' && !isDarkPage(page) ? 'dark' : 'light';
  const scene = sceneOf(page, { measure, live: false, colors });
  const bounds = boundsWithTexts(scene, measure) ?? { x: 0, y: 0, width: 1, height: 1 };
  const { x, y, width, height } = grow(bounds, options.margin ?? 10);
  const flows = [...scene.lines.values()].some(({ line }) => line.flow !== undefined);
  const background = options.background ?? paperOf(page, colors);
  return svgText(
    mark(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        width,
        height,
        viewBox: [x, y, width, height].map((value) => String(tidy(value))).join(' '),
        content: options.embed === true ? writeDrawio(diagram) : undefined,
      },
      [
        ...(background === undefined
          ? []
          : [mark('rect', { x, y, width, height, fill: background })]),
        ...(flows ? [mark('style', {}, [FLOW_STYLE])] : []),
        ...scene.marks,
      ],
    ),
  );
}
