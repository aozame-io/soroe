/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** A line of the HTML. A press on a name, a value or a text turns that into a field. */
import { useContext } from '#preact';
import type { TreeRow } from '#ui/jsx';

import { t } from '../../../common/i18n';
import type { HtmlNode } from '../shared';
import { HtmlEditor } from './htmlEditor';
import { changeOf, keyOf, nextPart, type Part, partsOf } from './htmlParts';
import { type Leave, LineField } from './lineField';
import { WritingContext } from './writing';

import s from './elements.module.css';

/** A long value, such as a list of variables in `style`, would push all else out of sight. The field has it whole. */
const LONG = 120;
const short = (value: string): string => (value.length > LONG ? `${value.slice(0, LONG)}…` : value);

const LABELS = { name: 'Attribute', new: 'Attribute', text: 'Text' } as const;

function PartOf({
  node,
  part,
  look,
  children,
}: {
  node: HtmlNode;
  part: Part;
  look?: string | undefined;
  children: string;
}) {
  const writing = useContext(WritingContext);
  const key = keyOf(part);
  if (writing?.at?.node !== node.id || keyOf(writing.at.part) !== key)
    return (
      <span class={look} data-part={key} title={children.length > LONG ? children : undefined}>
        {short(children)}
      </span>
    );
  const send = (typed: string): void => {
    const action = changeOf(node, part, typed);
    if (action !== undefined) writing.act(action);
  };
  const leave = (how: Leave): void => {
    const next =
      how === 'next' || how === 'previous' ? nextPart(node, part, how === 'previous') : undefined;
    writing.goTo(next === undefined ? undefined : { node: node.id, part: next }, how !== 'blur');
  };
  const isLive = part.kind === 'text' || part.kind === 'value';
  return (
    <span class={look} data-writing="">
      <LineField
        key={key}
        label={part.kind === 'value' ? part.name : t(LABELS[part.kind])}
        value={part.kind === 'new' ? '' : children}
        write={isLive ? send : undefined}
        commit={send}
        leave={leave}
      />
    </span>
  );
}

function Attribute({ node, name, value }: { node: HtmlNode; name: string; value: string }) {
  const writing = useContext(WritingContext);
  const part: Part = { kind: 'value', name };
  const isWritten = writing?.at?.node === node.id && keyOf(writing.at.part) === keyOf(part);
  return (
    <span>
      {' '}
      <PartOf node={node} part={{ kind: 'name', name }} look={s['attr']}>
        {name}
      </PartOf>
      {value === '' && !isWritten ? null : (
        <>
          =
          <span class={s['value']}>
            "
            <PartOf node={node} part={part}>
              {value}
            </PartOf>
            "
          </span>
        </>
      )}
    </span>
  );
}

function StartTag({ node, selected }: { node: HtmlNode; selected: boolean }) {
  const writing = useContext(WritingContext);
  const adds = writing?.at?.node === node.id && writing.at.part.kind === 'new';
  return (
    <>
      <span class={s['tag']}>&lt;{node.tag}</span>
      {node.attrs.map(([name, value]) => (
        <Attribute key={name} {...{ node, name, value }} />
      ))}
      {selected || adds ? (
        <>
          {' '}
          <PartOf node={node} part={{ kind: 'new' }} look={adds ? s['attr'] : s['add']}>
            +
          </PartOf>
        </>
      ) : null}
      <span class={s['tag']}>&gt;</span>
    </>
  );
}

function Words({ node, children }: { node: HtmlNode; children: string }) {
  if (!partsOf(node).some(({ kind }) => kind === 'text'))
    return <span data-part="whole">{short(children)}</span>;
  return (
    <PartOf node={node} part={{ kind: 'text' }}>
      {children}
    </PartOf>
  );
}

export function Line({ item, open, level, selected }: TreeRow<HtmlNode>) {
  const writing = useContext(WritingContext);
  const { id, tag, text, children } = item;
  const whole = writing?.whole?.node === id ? writing.whole : undefined;
  return (
    <span
      class={s['node']}
      data-node={id}
      data-selected={selected || undefined}
      style={{ '--level': level - 1 }}
    >
      {children === undefined ? (
        <span class={s['space']} />
      ) : (
        <span class={s['arrow']} data-open={open || undefined} />
      )}
      {whole === undefined ? (
        <>
          {tag === undefined ? null : <StartTag node={item} selected={selected} />}
          {text === undefined ? null : <Words node={item}>{text}</Words>}
          {tag === undefined || (children !== undefined && open) ? null : (
            <span class={s['tag']}>
              {children === undefined ? '' : '…'}&lt;/{tag}&gt;
            </span>
          )}
        </>
      ) : (
        <HtmlEditor
          html={whole.html}
          write={(html) => writing?.act({ type: 'writeHtml', node: id, html })}
          close={() => writing?.closeWhole()}
        />
      )}
    </span>
  );
}
