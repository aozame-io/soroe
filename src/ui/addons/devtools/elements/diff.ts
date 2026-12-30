/** What was changed, as lines with `-` and `+`. */
import { t } from '../../../common/i18n';
import type { ArgEdit, Change, HtmlEdit, StyleEdit } from '../shared';

export type DiffLine = { sign: '-' | '+' | ' '; text: string };
/** The changes at one place: a rule, or an element. */
export type DiffPart = { title: string; edits: Change[]; lines: DiffLine[] };

/** One tag per line, or a long line would hide what is different. */
const linesOf = (html: string): string[] =>
  html === '' ? [] : html.replaceAll(/>\s*</gu, '>\n<').split('\n');

const sameAtStart = (a: readonly string[], b: readonly string[]): number => {
  const at = a.findIndex((line, i) => line !== b[i]);
  return at === -1 ? a.length : at;
};

const signed = (sign: DiffLine['sign'], lines: readonly string[]): DiffLine[] =>
  lines.map((text) => ({ sign, text }));

export function htmlDiff({ before, after }: HtmlEdit): DiffLine[] {
  const [old, now] = [linesOf(before), linesOf(after)];
  const start = sameAtStart(old, now);
  const end = sameAtStart(old.slice(start).toReversed(), now.slice(start).toReversed());
  return [
    // One line before and after says where it is
    ...signed(' ', old.slice(Math.max(0, start - 1), start)),
    ...signed('-', old.slice(start, old.length - end)),
    ...signed('+', now.slice(start, now.length - end)),
    ...signed(' ', old.slice(old.length - end, old.length - end + 1)),
  ];
}

const styleLines = ({ prop, before, after }: StyleEdit): DiffLine[] => [
  ...(before === undefined ? [] : signed('-', [`  ${prop}: ${before};`])),
  ...signed('+', [`  ${prop}: ${after};`]),
];

const argLines = ({ name, before, after }: ArgEdit): DiffLine[] => [
  ...(before === undefined ? [] : signed('-', `${name}: ${before}`.split('\n'))),
  ...(after === undefined ? [] : signed('+', `${name}: ${after}`.split('\n'))),
];

const placeOf = ({ where, context, source, story }: StyleEdit): string =>
  JSON.stringify([where, context, source, story]);

export function diffOf(edits: readonly Change[]): DiffPart[] {
  const args = edits.filter((edit) => edit.kind === 'arg');
  const styles = Map.groupBy(
    edits.filter((edit) => edit.kind === 'style'),
    placeOf,
  );
  return [
    ...(args[0] === undefined
      ? []
      : [
          {
            title: `${args[0].story} · ${t('Controls')}`,
            edits: args,
            lines: args.flatMap(argLines),
          },
        ]),
    ...[...styles.values()].flatMap((group): DiffPart[] => {
      const [first] = group;
      if (first === undefined) return [];
      const { where, context, source, story } = first;
      return [
        {
          title: [story, source].filter((words) => words !== undefined && words !== '').join(' · '),
          edits: group,
          lines: [
            ...signed(' ', [...context.map((words) => `${words} {`), `${where} {`]),
            ...group.flatMap(styleLines),
            ...signed(' ', ['}', ...context.map(() => '}')]),
          ],
        },
      ];
    }),
    ...edits
      .filter((edit) => edit.kind === 'html')
      .map((edit) => ({
        title: `${edit.story} · ${edit.where}`,
        edits: [edit],
        lines: htmlDiff(edit),
      })),
  ];
}

/** To hand on: to a person, a pull request or an AI agent. */
export const diffText = (edits: readonly Change[]): string =>
  diffOf(edits)
    .map(({ title, lines }) =>
      [title, ...lines.map(({ sign, text }) => `${sign} ${text}`)].join('\n'),
    )
    .join('\n\n');
