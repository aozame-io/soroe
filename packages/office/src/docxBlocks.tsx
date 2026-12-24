/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from './cx';
import { placeId } from './docxIds';
import { Inlines, type DocxView } from './docxText';
import type { Block, Paragraph, Table } from './wordModel';

import s from './office.module.css';

/** The place of a block in the file, by which something outside can point to it. */
type At = { at?: number | undefined };

function lookOf({ align, indent, fill }: Paragraph): Record<string, string> {
  return {
    ...(align === undefined ? {} : { textAlign: align }),
    ...(indent === undefined || indent === 0 ? {} : { paddingInlineStart: `${indent}px` }),
    ...(fill === undefined ? {} : { backgroundColor: fill }),
  };
}

function ParagraphView({ paragraph, view, at }: { paragraph: Paragraph; view: DocxView } & At) {
  const { heading, mark, list, places, children } = paragraph;
  const [place] = places;
  const about = {
    ...(place === undefined ? {} : { id: placeId(view.id, place) }),
    ...(at === undefined ? {} : { 'data-block': String(at) }),
    style: lookOf(paragraph),
  };
  const inner = (
    <>
      {mark === undefined || mark === '' ? null : (
        <span className={s['mark']} data-aside="">{`${mark} `}</span>
      )}
      <Inlines inlines={children} view={view} />
    </>
  );
  if (list !== undefined)
    return (
      <li {...about} className={s['item']}>
        {inner}
      </li>
    );
  if (heading !== undefined) {
    // The names of the headings are all of one kind to the types
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 1 to 6, which wordBlocks.ts sees to
    const Heading = `h${heading}` as 'h1';
    return (
      <Heading {...about} className={s['heading']}>
        {inner}
      </Heading>
    );
  }
  return (
    <p {...about} className={cx(s['paragraph'], children.length === 0 && s['is-empty'])}>
      {inner}
    </p>
  );
}

function TableView({ table, view, at }: { table: Table; view: DocxView } & At) {
  return (
    <div className={s['table-area']} data-block={at === undefined ? undefined : String(at)}>
      <table className={cx(s['table'], table.lined && s['is-lined'])}>
        <tbody>
          {table.rows.map(({ cells, isHead }, row) => (
            // oxlint-disable-next-line react/no-array-index-key -- a document that is read once and never changes
            <tr key={row}>
              {cells.map(({ columns, rows, fill, blocks }, column) => {
                const Cell = isHead ? 'th' : 'td';
                return (
                  <Cell
                    // oxlint-disable-next-line react/no-array-index-key -- as above
                    key={column}
                    colSpan={columns}
                    rowSpan={rows}
                    {...(isHead ? { scope: 'col' } : {})}
                    {...(fill === undefined ? {} : { style: { backgroundColor: fill } })}
                  >
                    <Blocks blocks={blocks} view={view} />
                  </Cell>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BlockView({ block, view, at }: { block: Block; view: DocxView } & At) {
  switch (block.type) {
    case 'paragraph': {
      return <ParagraphView paragraph={block} view={view} at={at} />;
    }
    case 'table': {
      return <TableView table={block} view={view} at={at} />;
    }
    case 'box': {
      return (
        <div className={s['box']} data-block={at === undefined ? undefined : String(at)}>
          <Blocks blocks={block.blocks} view={view} />
        </div>
      );
    }
    case 'page':
  }
  return <div className={s['page-end']} />;
}

/** Items of a list that follow each other, or one other block. */
type Group = { from: number; isList: boolean; blocks: Block[] };

function groupsOf(blocks: readonly Block[]): Group[] {
  const groups: Group[] = [];
  for (const [at, block] of blocks.entries()) {
    const isList = block.type === 'paragraph' && block.list !== undefined;
    const last = groups.at(-1);
    if (isList && last?.isList === true) last.blocks.push(block);
    else groups.push({ from: at, isList, blocks: [block] });
  }
  return groups;
}

/** Blocks one below the other. `counted` marks each with its place in the file. */
export function Blocks(props: { blocks: readonly Block[]; view: DocxView; counted?: boolean }) {
  const { blocks, view, counted = false } = props;
  return (
    <>
      {groupsOf(blocks).map(({ from, isList, blocks: group }) => {
        const drawn = group.map((block, index) => (
          <BlockView
            // oxlint-disable-next-line react/no-array-index-key -- a document that is read once and never changes
            key={from + index}
            block={block}
            view={view}
            at={counted ? from + index : undefined}
          />
        ));
        return isList ? (
          <ul key={from} className={s['list']}>
            {drawn}
          </ul>
        ) : (
          drawn
        );
      })}
    </>
  );
}
