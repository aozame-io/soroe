/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from '#icons';
import { Choice, Muted, ToolButton } from '#soroe-ui';

import { ChooseRow, ColorRow, NumberRow, TextRow } from './fields';
import { RULE_SIGNS, type MatchRule, type Rule, type ScaleRule } from './rule';
import { swatchesOf } from './swatches';
import type { DiagramWords } from './words';

import p from './panel.module.css';
import s from './rules.module.css';

type Set<T extends Rule> = (rule: T, group?: string) => void;
type RuleCardProps = {
  rule: Rule;
  /** Its place on the page, from 1. */
  number: number;
  words: DiagramWords;
  /** The id of the `datalist` with the names of the data. */
  names: string;
  /** How many things it is for. */
  fits: number;
  set: Set<Rule>;
  isLast: boolean;
  onMove: (by: -1 | 1) => void;
  onRemove: () => void;
};

const COLORS = [
  { name: 'fillColor', word: 'fill', standard: '#fadcdf' },
  { name: 'strokeColor', word: 'stroke', standard: '#c0303d' },
  { name: 'fontColor', word: 'textColor', standard: '#c0303d' },
] as const;
/** What the card has a field for. */
const KNOWN = new Set(['fillColor', 'strokeColor', 'fontColor', 'fontStyle', 'dashed']);

type PartProps<T extends Rule> = { rule: T; words: DiagramWords; set: Set<T> };
const colorsFor = (words: DiagramWords) => ({
  swatches: swatchesOf(words.colorNames),
  swatchesLabel: words.swatches,
});

/** What a rule makes of the things that it is for. */
function LookRows({ rule, words, set }: PartProps<MatchRule>) {
  const { style } = rule;
  const put = (name: string, value: string | undefined, group?: string): void => {
    const others = Object.entries(style).filter(([key]) => key !== name);
    const own: [string, string][] = value === undefined ? [] : [[name, value]];
    set({ ...rule, style: Object.fromEntries([...others, ...own]) }, group);
  };
  const others = Object.keys(style).filter((name) => !KNOWN.has(name));
  return (
    <>
      {COLORS.map(({ name, word, standard }) => (
        <ColorRow
          key={name}
          {...colorsFor(words)}
          label={words[word]}
          value={style[name]}
          standard={standard}
          onChange={(color) => put(name, color, name)}
        />
      ))}
      <div className={s['checks']}>
        <Choice
          type="checkbox"
          checked={style['fontStyle'] === '1'}
          onChange={(on: boolean) => put('fontStyle', on ? '1' : undefined)}
        >
          {words.bold}
        </Choice>
        <Choice
          type="checkbox"
          checked={style['dashed'] === '1'}
          onChange={(on: boolean) => put('dashed', on ? '1' : undefined)}
        >
          {words.dashes.dashed}
        </Choice>
      </div>
      {others.length === 0 ? null : <Muted>{words.ruleAlso(others.join(', '))}</Muted>}
    </>
  );
}

/** The numbers and the colors of a scale. */
function ScaleRows({ rule, words, set }: PartProps<ScaleRule>) {
  const { colors, min, max, target } = rule;
  const targets = COLORS.map(({ name, word }): [string, string] => [name, words[word]]);
  const isKnown = targets.some(([name]) => name === target);
  return (
    <>
      <NumberRow
        label={words.scaleFrom}
        value={min}
        onChange={(next) => set({ ...rule, min: next }, 'min')}
      />
      <NumberRow
        label={words.scaleTo}
        value={max}
        onChange={(next) => set({ ...rule, max: next }, 'max')}
      />
      <ChooseRow
        label={words.scaleTarget}
        value={target}
        options={isKnown ? targets : [...targets, [target, target]]}
        onChange={(next) => set({ ...rule, target: next })}
      />
      {colors.map((color, at) => (
        // oxlint-disable-next-line react/no-array-index-key -- a color is known by its place
        <div key={at} className={p['layer']}>
          <ColorRow
            {...colorsFor(words)}
            label={words.scaleColor(at + 1)}
            value={color}
            onChange={(next) => {
              if (next !== undefined)
                set({ ...rule, colors: colors.with(at, next) }, `color ${String(at)}`);
            }}
          />
          <ToolButton
            icon={<TrashIcon />}
            label={words.removeScaleColor(at + 1)}
            disabled={colors.length <= 2}
            onClick={() => set({ ...rule, colors: colors.toSpliced(at, 1) })}
          />
        </div>
      ))}
      <ToolButton
        icon={<PlusIcon />}
        label={words.addScaleColor}
        onClick={() => set({ ...rule, colors: [...colors, colors.at(-1) ?? '#ffffff'] })}
      />
    </>
  );
}

/** The rule with another condition. What it was given before stays, where the new one has a place for it. */
function withSign(rule: Rule, sign: string): Rule {
  const { property, tags } = rule;
  if (sign === 'scale')
    return {
      property,
      tags,
      op: 'scale',
      min: 0,
      max: 100,
      colors: ['#d8f0dc', '#fadcdf'],
      target: 'fillColor',
    };
  const op = RULE_SIGNS.find((one) => one === sign) ?? '=';
  if (rule.op !== 'scale') return { ...rule, op };
  const [color = '#fadcdf'] = rule.colors.toReversed();
  return { property, tags, op, value: '', style: { [rule.target]: color } };
}

/** One rule: the data that it is for, and what it makes of it. */
export function RuleCard(props: RuleCardProps) {
  const { rule, number, words, names, fits, set, isLast, onMove, onRemove } = props;
  const { op, property, tags = '' } = rule;
  const hasValue = op !== 'scale' && op !== 'empty' && op !== 'notEmpty';
  return (
    <div role="group" aria-label={words.rule(number)}>
      <div className={s['head']}>
        <strong>{words.rule(number)}</strong>
        <span className={s['fits']}>{words.ruleFits(fits)}</span>
        <ToolButton
          icon={<ArrowUpIcon />}
          label={words.ruleUp(number)}
          disabled={number === 1}
          onClick={() => onMove(-1)}
        />
        <ToolButton
          icon={<ArrowDownIcon />}
          label={words.ruleDown(number)}
          disabled={isLast}
          onClick={() => onMove(1)}
        />
        <ToolButton icon={<TrashIcon />} label={words.removeRule(number)} onClick={onRemove} />
      </div>
      <div className={s['sides']}>
        <div className={s['side']}>
          <TextRow
            label={words.ruleData}
            value={property}
            list={names}
            onChange={(next) => set({ ...rule, property: next }, 'property')}
          />
          <ChooseRow
            label={words.ruleSign}
            value={op}
            options={[...RULE_SIGNS, 'scale' as const].map((one) => [one, words.ruleSigns[one]])}
            onChange={(next) => set(withSign(rule, next))}
          />
          {hasValue ? (
            <TextRow
              mayBeEmpty
              label={words.ruleValue}
              value={rule.value}
              onChange={(value) => set({ ...rule, value }, 'value')}
            />
          ) : null}
          {tags === '' ? null : <Muted>{words.ruleTags(tags)}</Muted>}
        </div>
        <div className={s['side']}>
          {rule.op === 'scale' ? (
            <ScaleRows rule={rule} words={words} set={set} />
          ) : (
            <LookRows rule={rule} words={words} set={set} />
          )}
        </div>
      </div>
    </div>
  );
}
