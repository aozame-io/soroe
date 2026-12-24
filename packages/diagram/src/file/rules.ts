/** The rules of a page in a file. In a `.drawio` file they are JSON in an attribute of the cell that all others lie in. */
import { RULE_SIGNS, type Rule } from '../rule';
import { DiagramError } from './error';
import { list, number, oneOf, partsOf, record, string, type Read } from './values';
import { el, withAttrs, type XmlElement } from './xml';

const RULES = 'styleRules';

const said: Read<string> = (value, at) =>
  typeof value === 'number' ? String(value) : string(value, at);
/** diagrams.net takes a number between quotes too. */
const amount: Read<number> = (value, at) =>
  number(typeof value === 'string' && value.trim() !== '' ? Number(value) : value, at);
/** What is no text says nothing, and the rest of the rule still counts. */
const style: Read<Record<string, string>> = (value, at) =>
  Object.fromEntries(
    Object.entries(record((one) => one)(value, at)).flatMap(([name, one]): [string, string][] =>
      typeof one === 'string' || typeof one === 'number' ? [[name, String(one)]] : [],
    ),
  );

export const readRule: Read<Rule> = (value, at) => {
  const { need, get } = partsOf(value, at);
  const common = { property: need('property', string), tags: get('tags', string, undefined) };
  const op = need('op', oneOf(...RULE_SIGNS, 'scale'));
  if (op === 'scale')
    return {
      ...common,
      op,
      min: need('min', amount),
      max: need('max', amount),
      colors: need('colors', list(string)),
      target: need('target', string),
    };
  return { ...common, op, value: get('value', said, ''), style: get('style', style, {}) };
};

/** As it is written: these two hold nothing against a value. */
export const ruleAs = (rule: Rule): object =>
  (rule.op === 'empty' || rule.op === 'notEmpty') && rule.value === ''
    ? { ...rule, value: undefined }
    : rule;

/** The rules in the text of the attribute. One that we do not know is passed over. */
function rulesOf(text: string | undefined): readonly Rule[] | undefined {
  if (text === undefined) return undefined;
  let all: unknown;
  try {
    all = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!Array.isArray(all)) return undefined;
  const found = all.flatMap((one: unknown): Rule[] => {
    try {
      return [readRule(one, RULES)];
    } catch (error) {
      if (error instanceof DiagramError) return [];
      throw error;
    }
  });
  return found.length === 0 ? undefined : found;
}
/** The rules that the outermost cell of a page carries. */
export const rulesIn = (around: XmlElement | undefined): readonly Rule[] | undefined =>
  rulesOf(around?.attrs[RULES]);

/** The outermost cell with these rules. While they are those it has, it stays as it is, with what we do not know. */
export function withRulesIn(element: XmlElement, rules: readonly Rule[] = []): XmlElement {
  const isCell = element.name === 'mxCell';
  const text = rules.length === 0 ? undefined : JSON.stringify(rules.map(ruleAs));
  const before = isCell ? undefined : rulesIn(element);
  if (text === (before && JSON.stringify(before.map(ruleAs)))) return element;
  if (!isCell) return withAttrs(element, { [RULES]: text });
  if (text === undefined) return element;
  const { id = '0', value = '' } = element.attrs;
  const inside = withAttrs(element, { id: undefined, value: undefined });
  return el('object', { label: value, [RULES]: text, id }, [inside]);
}
