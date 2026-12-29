/**
 * `@soroe/soroe/ui`: the parts that Soroe's own screens are made of, for addons. They are plain DOM and work
 * in both halves: panels and tools of the manager, and what an addon draws on a page of the preview.
 *
 *   import { button, textField } from '@soroe/soroe/ui';
 *
 *   button({ onClick: save }, 'Save');
 *
 * Every part is a function that returns an element, with the look of the catalog's theme.
 */
export {
  badge,
  button,
  choice,
  choices,
  drawing,
  empty,
  errorBox,
  icon,
  muted,
  panelHeader,
  selectField,
  setInvalid,
  switchField,
  textArea,
  textField,
  tool,
} from '#ui';
