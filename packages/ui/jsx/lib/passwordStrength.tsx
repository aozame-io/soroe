/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';

import s from './passwordStrength.module.css';

export type PasswordStrengthProps = {
  /**
   * How hard the password is to guess, from 0 (nothing typed, or guessed at once) to 4. The app works
   * it out, with its own rules or a library: this only shows it.
   */
  score: 0 | 1 | 2 | 3 | 4;
  /**
   * The score in words, and what would make it better: `Weak. Use 12 or more characters.` Screen
   * readers read it when it changes. Empty while nothing is typed.
   */
  text: string;
};

const STEPS = [1, 2, 3, 4] as const;
const TONES = [undefined, 'weak', 'fair', 'good', 'good'] as const;

/**
 * How strong a new password is, while it is typed. It fits in the `hint` of a `FormField`, so that
 * the field is described by it. It does not stop a form: say what is refused in the `error`.
 */
export function PasswordStrength({ score, text }: PasswordStrengthProps) {
  const tone = TONES[score];
  return (
    <span className={cx(s['strength'], tone !== undefined && s[`is-${tone}`])}>
      <span className={s['steps']} aria-hidden="true">
        {STEPS.map((step) => (
          <span key={step} className={cx(s['step'], step <= score && s['is-on'])} />
        ))}
      </span>
      <span role="status">{text}</span>
    </span>
  );
}
