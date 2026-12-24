/**
 * What the files say in words of the shapes of BPMN. A shape holds numbers only, so each word is one: its place here.
 * A drawing of our own form has these numbers in it, so a new word goes to the end of its list, and none is taken away.
 */
import type { Params } from './form';

export const WORD_PARAMS = {
  /** What the edge of an event says: where it stands, and whether it stops what it stands on. */
  outline: [
    'none',
    'standard',
    'eventInt',
    'eventNonint',
    'catching',
    'boundInt',
    'boundNonint',
    'throwing',
    'end',
  ],
  symbol: [
    'none',
    'general',
    'message',
    'timer',
    'escalation',
    'conditional',
    'link',
    'error',
    'cancel',
    'compensation',
    'signal',
    'multiple',
    'parallelMultiple',
    'terminate',
    'exclusiveGw',
    'parallelGw',
    'complexGw',
  ],
  taskMarker: [
    'abstract',
    'user',
    'service',
    'send',
    'receive',
    'manual',
    'businessRule',
    'script',
  ],
  gwType: ['none', 'exclusive', 'parallel', 'complex'],
  bpmnShapeType: ['none', 'subprocess', 'call', 'transaction'],
  rectStyle: ['square', 'rounded'],
  bpmnTransferType: ['none', 'input', 'output'],
  bpmnConversationType: ['conv', 'call'],
} as const;
export type WordParam = keyof typeof WORD_PARAMS;
export type WordOf<Name extends WordParam> = (typeof WORD_PARAMS)[Name][number];

const isWordParam = (name: string): name is WordParam => Object.hasOwn(WORD_PARAMS, name);
/** The word that a number stands for; nothing for a number that is only one. */
export function wordFor(name: string, value: number): string | undefined {
  return isWordParam(name) ? WORD_PARAMS[name][value] : undefined;
}
export function wordIn<Name extends WordParam>(
  params: Params,
  name: Name,
): WordOf<Name> | undefined {
  const words: readonly WordOf<Name>[] = WORD_PARAMS[name];
  return words[params[name] ?? -1];
}
/** The number that stands for a word, or -1. */
export function numberFor(name: WordParam, word: string | undefined): number {
  const words: readonly (string | undefined)[] = WORD_PARAMS[name];
  return words.indexOf(word);
}
/** The numbers of the words, of those that are known. */
export function numbersOf(find: (name: string) => string | undefined): [string, number][] {
  return Object.keys(WORD_PARAMS).flatMap((name): [string, number][] => {
    const at = isWordParam(name) ? numberFor(name, find(name)) : -1;
    return at === -1 ? [] : [[name, at]];
  });
}
export const isBpmn = (shape: string): boolean => shape.startsWith('bpmn');
