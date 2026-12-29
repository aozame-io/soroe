/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The rules of the chosen element, with every value ready to be typed over. */
import { useState } from '#preact';
import { PlusIcon } from '#ui/icons';
import { Button, IconButton } from '#ui/jsx';

import { t } from '../../../client/i18n';
import type { ElementsAction, StyleRule } from '../shared';
import { DeclarationLine } from './declarationLine';
import { NewLine } from './newLine';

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
          <NewLine {...{ rule: rule.id, variables, act }} done={() => setAdding(false)} />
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

export function Rules({
  rules,
  name,
  variables,
  act,
}: {
  rules: StyleRule[];
  name: string;
  variables: string[];
  act: Act;
}) {
  const [all, setAll] = useState<boolean>();
  const own = rules.filter(({ from }) => from === undefined);
  // An element without styles of its own, such as a word in a button, looks as it does because of them
  const isOpen = all ?? own.every(({ declarations }) => declarations.length === 0);
  const inherited = Map.groupBy(
    rules.filter(({ from }) => from !== undefined),
    ({ from }) => from ?? '',
  );
  return (
    <div class={s['rules']}>
      {own.map((rule) => (
        <Rule key={rule.id} {...{ rule, name, variables, act }} />
      ))}
      {inherited.size === 0 ? null : (
        <Button aria-expanded={isOpen} onClick={() => setAll(!isOpen)}>
          {t('Inherited styles')}
        </Button>
      )}
      {isOpen
        ? [...inherited].map(([from, group]) => (
            <div key={from}>
              <h3>{t('Inherited from {name}', { name: from })}</h3>
              {group.map((rule) => (
                <Rule key={rule.id} {...{ rule, name, variables, act }} />
              ))}
            </div>
          ))
        : null}
    </div>
  );
}
