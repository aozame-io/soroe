/** What a rule of a page is made of: it gives the things whose data matches another look. */

export const RULE_SIGNS = [
  '=',
  '!=',
  '<',
  '<=',
  '>',
  '>=',
  'contains',
  'empty',
  'notEmpty',
] as const;
export type RuleSign = (typeof RULE_SIGNS)[number];

type RuleFor = {
  /** The name of the value that is looked at. `label` is the text, and `link` and `tooltip` are these. */
  readonly property: string;
  /** Names with spaces between them: only for things that have one of these tags. Left out, for all. */
  readonly tags?: string | undefined;
};
/** A look for the things whose value stands in this way to `value`. */
export type MatchRule = RuleFor & {
  readonly op: RuleSign;
  readonly value: string;
  /** What changes, in the words of a style of a `.drawio` file: `fillColor`, `strokeWidth`… */
  readonly style: Readonly<Record<string, string>>;
};
/** A color that goes by a number: the first of `colors` at `min`, the last at `max`. */
export type ScaleRule = RuleFor & {
  readonly op: 'scale';
  readonly min: number;
  readonly max: number;
  readonly colors: readonly string[];
  /** What gets the color: `fillColor`, `strokeColor`… */
  readonly target: string;
};
export type Rule = MatchRule | ScaleRule;

/** No more than this many of a page count, as in diagrams.net. */
export const MOST_RULES = 100;
