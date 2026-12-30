/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The styles that count for the chosen element, as a table: the property at the left, its value at the right. */
import { type ComponentChildren, useState } from '#preact';
import { PlusIcon } from '#ui/icons';
import { IconButton, Table, TableSection } from '#ui/jsx';

import { t } from '../../../client/i18n';
import type { StyleRule } from '../shared';
import { NewProperty } from './newProperty';
import type { StylesProps } from './rules';
import { ValueField } from './valueField';

import s from './elements.module.css';

const COLUMNS = 3;

function Property({ children }: { children: ComponentChildren }) {
  return (
    <th scope="row">
      <code class={s['prop']}>{children}</code>
    </th>
  );
}

function Rows({ rules, variables, act }: { rules: StyleRule[] } & Omit<StylesProps, 'name'>) {
  return rules.flatMap(({ id, selector, context, source, declarations }) =>
    declarations
      .filter(({ over }) => !over)
      .map((line) => (
        <tr key={`${id} ${line.prop}`} data-edited={line.edit !== undefined || undefined}>
          <Property>{line.prop}</Property>
          <td class={s['wide']}>
            <span class={s['cell']}>
              <ValueField {...{ rule: id, line, variables, act }} />
            </span>
          </td>
          <td class={s['where']} title={[...context, source].join(' ')}>
            {selector ?? 'element.style'}
          </td>
        </tr>
      )),
  );
}

export function Applied({ rules, name, variables, act }: StylesProps) {
  const [adding, setAdding] = useState(false);
  const own = rules.filter(({ from }) => from === undefined);
  const inherited = Map.groupBy(
    rules.filter(
      ({ from, declarations }) => from !== undefined && declarations.some(({ over }) => !over),
    ),
    ({ from }) => from ?? '',
  );
  // What is added here goes to the element alone
  const style = own.find(({ selector }) => selector === undefined)?.id;
  return (
    <div class={s['applied']}>
      <Table label={t('Styles of {name}', { name })} compact>
        <thead>
          <tr>
            <th scope="col">{t('Property')}</th>
            <th scope="col">{t('Value')}</th>
            <th scope="col" class={s['where']}>
              {t('Rule')}
            </th>
          </tr>
        </thead>
        <tbody>
          <Rows {...{ rules: own, variables, act }} />
          {adding && style !== undefined ? (
            <NewProperty {...{ rule: style, variables, act }} done={() => setAdding(false)}>
              {(prop, value) => (
                <tr>
                  <Property>{prop}</Property>
                  <td class={s['wide']}>
                    <span class={s['cell']}>{value}</span>
                  </td>
                  <td class={s['where']}>element.style</td>
                </tr>
              )}
            </NewProperty>
          ) : null}
          {style === undefined ? null : (
            <tr>
              <td colSpan={COLUMNS}>
                <IconButton
                  icon={<PlusIcon />}
                  label={t('Add a property to {name}', { name })}
                  onClick={() => setAdding(true)}
                />
              </td>
            </tr>
          )}
        </tbody>
        {[...inherited].map(([from, group]) => (
          <tbody key={from} class={s['inherited']}>
            <TableSection columns={COLUMNS}>
              {t('Inherited from {name}', { name: from })}
            </TableSection>
            <Rows {...{ rules: group, variables, act }} />
          </tbody>
        ))}
      </Table>
    </div>
  );
}
