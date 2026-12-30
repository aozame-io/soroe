/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The rules of the chosen element, with every value ready to be typed over. */
import { useState } from '#preact';
import { PlusIcon } from '#ui/icons';
import { IconButton } from '#ui/jsx';

import { t } from '../../../common/i18n';
import type { ElementsAction, StyleRule } from '../shared';
import { DeclarationLine } from './declarationLine';
import { NewProperty } from './newProperty';

import s from './elements.module.css';

type Act = (action: ElementsAction) => void;

function Rule({
  rule,
  name,
  variables,
  act,
}: {
  rule: StyleRule;
  name: string;
  variables: string[];
  act: Act;
}) {
  const [adding, setAdding] = useState(false);
  const selector = rule.selector ?? 'element.style';
  return (
    <section class={s['rule']} aria-label={`${rule.from ?? name} ${selector}`}>
      <div class={s['source']}>{rule.source}</div>
      {rule.context.map((words) => (
        <div key={words} class={s['context']}>
          {words}
        </div>
      ))}
      <div>
        <span class={s['selector']}>{selector}</span> {'{'}
      </div>
      <ul>
        {rule.declarations.map((line) => (
          <DeclarationLine key={line.prop} {...{ rule: rule.id, line, variables, act }} />
        ))}
        {adding ? (
          <NewProperty {...{ rule: rule.id, variables, act }} done={() => setAdding(false)}>
            {(prop, value) => (
              <li class={s['line']}>
                {prop}: {value}
              </li>
            )}
          </NewProperty>
        ) : null}
      </ul>
      <div class={s['end']}>
        {'}'}
        <IconButton
          icon={<PlusIcon />}
          label={t('Add a property to {name}', { name: selector })}
          onClick={() => setAdding(true)}
        />
      </div>
    </section>
  );
}

export type StylesProps = {
  rules: StyleRule[];
  /** Of the element. */
  name: string;
  variables: string[];
  act: Act;
};

export function Rules({ rules, name, variables, act }: StylesProps) {
  const own = rules.filter(({ from }) => from === undefined);
  const inherited = Map.groupBy(
    rules.filter(({ from }) => from !== undefined),
    ({ from }) => from ?? '',
  );
  return (
    <div class={s['rules']}>
      {own.map((rule) => (
        <Rule key={rule.id} {...{ rule, name, variables, act }} />
      ))}
      {[...inherited].map(([from, group]) => (
        <section key={from} class={s['inherited']}>
          <h3>{t('Inherited from {name}', { name: from })}</h3>
          {group.map((rule) => (
            <Rule key={rule.id} {...{ rule, name, variables, act }} />
          ))}
        </section>
      ))}
    </div>
  );
}
