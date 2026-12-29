/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** A declaration as a line of its rule. */
import { ValueField, type ValueProps } from './valueField';

import s from './elements.module.css';

export function DeclarationLine(props: ValueProps) {
  const { prop, over, edit } = props.line;
  return (
    <li
      class={s['line']}
      data-over={over || undefined}
      data-edited={edit !== undefined || undefined}
    >
      <span class={s['prop']}>{prop}</span>: <ValueField {...props} />
    </li>
  );
}
