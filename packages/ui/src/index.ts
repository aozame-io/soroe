/** The design system of Soroe's own UI. Plain DOM: every component is a function that returns an element. */
export { badge, dot, TONES, type Tone } from './badge';
export { button, buttonLink, iconButton } from './button';
export { dialog, dialogActions, openDialog } from './dialog';
export { checkedOf, cx, h, hasClass, toggleClass, valueOf, type Attrs, type Child } from './dom';
export { empty, errorBox, muted } from './feedback';
export {
  choice,
  choices,
  selectField,
  setInvalid,
  switchField,
  textArea,
  textField,
} from './field';
export { icon, ICON_NAMES, type IconName, type IconRef, type IconSize } from './icons';
export { kbd } from './kbd';
export {
  menuAnchor,
  menuBody,
  menuCheckbox,
  menuDetails,
  menuField,
  menuItem,
  menuSeparator,
} from './menu';
export { log, logName, logText, panelHead } from './panel';
export { tab, tabList, tabs, type Tab } from './tabs';
export { setToolActive, tool, toolButton, toolMenu, toolSeparator, type MenuItem } from './toolbar';
export { keepFocus, toggleSelectList, toolSelect, type SelectItem } from './toolSelect';
