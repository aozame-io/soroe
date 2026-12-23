/** アイコンの一覧（IconList.ts）。ビルドのときに packages/icons から作る（VitePress の data loader） */
import { listIcons, type ListedIcon } from '../../../packages/icons/list';

declare const data: ListedIcon[];
export { data };

export default {
  watch: ['../../../packages/icons/src/{icons,drawings,drawings.solid}.ts'],
  load: listIcons,
};
