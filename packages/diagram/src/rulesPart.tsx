/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, useRef } from '#jsx';
import { Button, Dialog, DialogActions, Muted } from '#soroe-ui';

import type { Commands } from './editor/commands';
import { legendOf } from './editor/legend';
import type { PanelProps } from './formatParts';
import type { Thing } from './model';
import { MOST_RULES, type Rule } from './rule';
import { RuleCard } from './ruleCard';
import { isFor } from './shapes/ruling';

import p from './panel.module.css';
import s from './rules.module.css';

/** The names of the data on the page, and those that every thing has. */
const namesIn = (things: readonly Thing[]): string[] => [
  ...new Set([...things.flatMap(({ data = [] }) => data.map(({ name }) => name)), 'label', 'link']),
];
const FIRST = { fillColor: '#fadcdf', strokeColor: '#c0303d' } as const;

/** The rules of the page: how many there are, and the window to change them in. */
export function RulesPart({ editor, commands, words }: PanelProps & { commands: Commands }) {
  const id = useId();
  const namesId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const { rules = [], things } = editor.page();
  const names = namesIn(things);
  const put = (next: readonly Rule[], group?: string): void => {
    editor.edit(
      (page) => ({ ...page, rules: next.length === 0 ? undefined : next }),
      group === undefined ? {} : { group },
    );
  };
  const add = (): void => {
    put([...rules, { property: names[0] ?? 'label', op: '=', value: '', style: FIRST }]);
  };
  const move = (at: number, by: -1 | 1): void => {
    const [one, other] = [rules[at], rules[at + by]];
    if (one !== undefined && other !== undefined) put(rules.with(at, other).with(at + by, one));
  };
  const addLegend = (): void => {
    listRef.current?.closest('dialog')?.close();
    commands.stampBelow(legendOf(rules, words, { layer: editor.layer(), measure: editor.measure }));
    commands.fit();
  };
  return (
    <section className={p['part']} aria-label={words.rules}>
      <h3 className={p['title']}>{words.rules}</h3>
      {rules.length === 0 ? null : <Muted>{words.ruleCount(rules.length)}</Muted>}
      <Button opens={id}>{words.editRules}</Button>
      <Dialog id={id} title={words.rules} description={words.rulesHint} wide>
        <datalist id={namesId}>
          {names.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </datalist>
        <ol ref={listRef} className={s['rules']}>
          {rules.map((rule, at) => (
            // oxlint-disable-next-line react/no-array-index-key -- a rule has nothing else to know it by, and its place is its name
            <li key={at} className={s['rule']}>
              <RuleCard
                rule={rule}
                number={at + 1}
                words={words}
                names={namesId}
                fits={things.filter((thing) => isFor(rule, thing)).length}
                set={(next, group) =>
                  put(
                    rules.with(at, next),
                    group === undefined ? undefined : `rule ${String(at)} ${group}`,
                  )
                }
                isLast={at === rules.length - 1}
                onMove={(by) => move(at, by)}
                onRemove={() => put(rules.toSpliced(at, 1))}
              />
            </li>
          ))}
        </ol>
        <Button disabled={rules.length >= MOST_RULES} onClick={add}>
          {words.addRule}
        </Button>
        <DialogActions>
          <Button disabled={rules.length === 0} onClick={addLegend}>
            {words.addLegend}
          </Button>
          <Button tone="primary" closes={id}>
            {words.close}
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );
}
