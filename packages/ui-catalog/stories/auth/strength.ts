/**
 * A small measure of a password, for the samples. It only looks at the length and at a few bad
 * habits. In an app, take a library that knows common passwords (zxcvbn-ts and the like), and let
 * the server refuse what has been leaked: the measure here cannot know that.
 */
export type Strength = { score: 0 | 1 | 2 | 3 | 4; text: string };

/** The least a password needs. No rules about kinds of letters: length does more (NIST SP 800-63B). */
const LEAST = 8;

const COMMON = /^(?:password|passw0rd|qwerty|letmein|welcome|admin|iloveyou|abc123|\d+)\d*$/iu;
const TEXTS = [
  '',
  'Too easy to guess. Use 12 or more characters.',
  'Weak. Make it longer.',
  'Good. A few more characters make it strong.',
  'Strong.',
] as const;

export function strengthOf(password: string): Strength {
  if (password === '') return { score: 0, text: TEXTS[0] };
  const kinds = new Set(password).size;
  let score: Strength['score'] = 1;
  if (password.length >= 16) score = 4;
  else if (password.length >= 12) score = 3;
  else if (password.length >= LEAST) score = 2;
  // One letter over and over, or a word everyone tries first
  if (kinds < 5 || COMMON.test(password)) score = 1;
  return { score, text: TEXTS[score] };
}
