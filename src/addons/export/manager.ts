/**
 * Export addon (manager): a toolbar button whose list saves what the canvas shows as a PNG, WebP or SVG
 * picture or as a PDF, and, in a built catalog, the catalog itself as a ZIP archive or into a folder.
 */
import { drawing, keepFocus, type SelectItem, toggleSelectList, tool } from '#ui';
import { download as downloadIcon } from '#ui/drawings';

import { t } from '../../client/i18n';
import { icon } from '../../client/icons';
import { config } from '../../client/manager/state';
import { onDocsPage, onGrid } from '../../client/manager/storyOnly';
import { SET_GLOBALS } from '../../coreEvents';
import { addons, type API, types } from '../../manager';
import { catalogFiles, writeCatalog, zipCatalog } from './catalog';
import { download } from './download';
import { type Progress, type ProgressNote, progressNote } from './progressNote';
import {
  ADDON_ID,
  fileName,
  type Format,
  FORMATS,
  SAVE,
  SAVED,
  type SaveRequest,
  type SaveResult,
  type Target,
} from './shared';

const ICON = drawing(downloadIcon);

const formatTitle = (format: Format): string =>
  ({
    png: t('PNG picture'),
    webp: t('WebP picture'),
    svg: t('SVG drawing (shapes and text)'),
    pdf: t('PDF (opens the print dialog)'),
  })[format];

type PickFolder = (options: { mode: 'readwrite' }) => Promise<FileSystemDirectoryHandle>;

/** The File System Access API's folder dialog, where the browser has one. */
function folderPicker(): PickFolder | undefined {
  const pick: unknown = Reflect.get(globalThis, 'showDirectoryPicker');
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the browser's function, by its documented shape
  return typeof pick === 'function' ? (pick.bind(globalThis) as PickFolder) : undefined;
}

const note = (api: API, headline: string, subHeadline?: string): void => {
  api.addNotification({
    id: ADDON_ID,
    content: subHeadline === undefined ? { headline } : { headline, subHeadline },
  });
};

/** Safari writes no WebP: asked for one, its canvas hands back a PNG. */
const writesWebp = (): boolean =>
  document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp');

const pictures = (target: Target, group: string): SelectItem[] =>
  FORMATS.filter((format) => format !== 'webp' || writesWebp()).map((format) => ({
    value: `${target}:${format}`,
    title: formatTitle(format),
    group,
  }));

/** How far the reading of the catalog is. */
const progress = (done: number, of: number): Progress => ({
  done,
  of,
  text: t('{done} of {n} files', { done, n: of }),
});

/** A picture that is ready before this shows no bar. */
const QUIET_MS = 400;

addons.register(ADDON_ID, (api) => {
  /** The files of this catalog, once known. A dev server has no list: there is nothing built to hand out. */
  let files: string[] = [];
  void (async () => {
    if (!config.dev) files = await catalogFiles(document.baseURI);
  })();
  let busy = false;

  const saveCatalog = async (into: 'zip' | 'folder'): Promise<void> => {
    if (busy) return;
    const stop = new AbortController();
    let box: ProgressNote | undefined;
    try {
      // The dialog first: a browser shows it only right after the click
      const folder = into === 'folder' ? await folderPicker()?.({ mode: 'readwrite' }) : undefined;
      busy = true;
      box = progressNote(t('Downloading the catalog'), () => stop.abort());
      box.update(progress(0, files.length));
      const reading = {
        signal: stop.signal,
        onProgress: (done: number, of: number) => box?.update(progress(done, of)),
      };
      if (folder === undefined) {
        const blob = await zipCatalog(document.baseURI, config.title, files, reading);
        download(blob, `${fileName(config.title, 'catalog')}.zip`);
      } else await writeCatalog(folder, document.baseURI, config.title, files, reading);
      note(api, t('Saved the catalog ({n} files)', { n: files.length }));
    } catch (error) {
      // Closing the folder dialog is not an error, nor is the button of the box
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        note(api, t('Could not save'), error instanceof Error ? error.message : String(error));
    } finally {
      box?.close();
      busy = false;
    }
  };

  /** The picture that is being made: the bar that says so, once it takes a while. */
  let making: { timer: ReturnType<typeof setTimeout>; box?: ProgressNote } | undefined;
  const made = (): void => {
    clearTimeout(making?.timer);
    making?.box?.close();
    making = undefined;
  };
  const make = (request: SaveRequest): void => {
    made();
    // The print dialog of a PDF says itself what goes on
    if (request.format !== 'pdf')
      making = {
        timer: setTimeout(() => {
          if (making !== undefined) making.box = progressNote(t('Making the picture…'));
        }, QUIET_MS),
      };
    api.emit(SAVE, request);
  };

  api.on(SAVED, (result: SaveResult) => {
    made();
    if (!result.ok) note(api, t('Could not save'), result.error);
    else if (result.skipped.length > 0)
      note(api, t('Saved. Not in the drawing:'), result.skipped.map((key) => t(key)).join(t(', ')));
  });

  // A preview that is loaded again has forgotten the picture it was making
  api.on(SET_GLOBALS, made);

  const items = (): SelectItem[] => {
    const catalog =
      files.length === 0
        ? []
        : [
            { value: 'catalog:zip', title: t('ZIP archive'), group: t('This catalog') },
            ...(folderPicker() === undefined
              ? []
              : [
                  { value: 'catalog:folder', title: t('Into a folder…'), group: t('This catalog') },
                ]),
          ];
    return [
      ...(onDocsPage() ? [] : pictures('component', t('Component'))),
      ...pictures('page', t('Whole page')),
      ...catalog,
    ];
  };

  const pick = (value: string): void => {
    const [target, kind] = value.split(':');
    if (target === 'catalog') {
      void saveCatalog(kind === 'folder' ? 'folder' : 'zip');
      return;
    }
    const format = FORMATS.find((f) => f === kind);
    const { storyId } = api.getUrlState();
    if (format === undefined || (target !== 'component' && target !== 'page')) return;
    const request: SaveRequest = { format, target, name: fileName(storyId ?? '', 'story') };
    make(request);
  };

  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOL,
    title: 'Save as a file',
    render: () => {
      const label = t('Save as a file');
      const button = tool(
        {
          title: label,
          'aria-label': label,
          'aria-haspopup': 'listbox',
          'aria-expanded': 'false',
          disabled: onGrid(),
          onMousedown: keepFocus,
          onClick: () => {
            toggleSelectList(button, { label, items: items(), value: undefined, onChange: pick });
          },
        },
        icon(ICON, 'l'),
      );
      button.dataset['exportTool'] = '';
      return button;
    },
  });
});
