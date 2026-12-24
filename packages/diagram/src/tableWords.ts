/** The words for tables, in each language. */
import type { TableIconName } from './tableIcon';

export type TableWords = {
  /** The title over the buttons. */
  table: string;
  rows: string;
  columns: string;
  /** What each button does. */
  tableActions: Readonly<Record<TableIconName, string>>;
};

export const TABLE_WORDS: Readonly<Record<'en' | 'ja' | 'zh', TableWords>> = {
  en: {
    table: 'Table',
    rows: 'Rows',
    columns: 'Columns',
    tableActions: {
      'row-before': 'Add a row above',
      'row-after': 'Add a row below',
      'row-back': 'Move the row up',
      'row-on': 'Move the row down',
      'row-remove': 'Delete the row',
      'row-select': 'Select the row',
      'column-before': 'Add a column on the left',
      'column-after': 'Add a column on the right',
      'column-back': 'Move the column left',
      'column-on': 'Move the column right',
      'column-remove': 'Delete the column',
      'column-select': 'Select the column',
      merge: 'Merge the cells',
      split: 'Split the merged cells',
      table: 'Select the whole table',
    },
  },
  ja: {
    table: '表',
    rows: '行の数',
    columns: '列の数',
    tableActions: {
      'row-before': '上に行を足す',
      'row-after': '下に行を足す',
      'row-back': '行を上へ動かす',
      'row-on': '行を下へ動かす',
      'row-remove': '行を削除',
      'row-select': '行を選ぶ',
      'column-before': '左に列を足す',
      'column-after': '右に列を足す',
      'column-back': '列を左へ動かす',
      'column-on': '列を右へ動かす',
      'column-remove': '列を削除',
      'column-select': '列を選ぶ',
      merge: 'セルを結合',
      split: 'セルの結合を解除',
      table: '表全体を選ぶ',
    },
  },
  zh: {
    table: '表格',
    rows: '行数',
    columns: '列数',
    tableActions: {
      'row-before': '在上方添加行',
      'row-after': '在下方添加行',
      'row-back': '上移行',
      'row-on': '下移行',
      'row-remove': '删除行',
      'row-select': '选择行',
      'column-before': '在左侧添加列',
      'column-after': '在右侧添加列',
      'column-back': '左移列',
      'column-on': '右移列',
      'column-remove': '删除列',
      'column-select': '选择列',
      merge: '合并单元格',
      split: '取消合并单元格',
      table: '选择整个表格',
    },
  },
};
