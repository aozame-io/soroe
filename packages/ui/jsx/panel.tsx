/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** The parts of a panel below the canvas: its bar, and a list of what happened. */
import type { ReactNode } from '#jsx';

import s from '../src/panel.module.css';

type Props = { children?: ReactNode };

/** The bar at the top of a panel, which stays while the panel scrolls: what is shown, then its actions. */
export function PanelHead({ children }: Props) {
  return <div className={s['head']}>{children}</div>;
}

/** Lines of what happened (calls, messages, events), each an `<li>`. */
export function Log({ children }: Props) {
  return <ul className={s['log']}>{children}</ul>;
}

export function LogName({ children }: Props) {
  return <span className={s['log-name']}>{children}</span>;
}

/** The text of a line as it was given, with its line breaks. */
export function LogText({ children }: Props) {
  return <code className={s['log-text']}>{children}</code>;
}
