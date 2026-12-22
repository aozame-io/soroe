/** The design system of Soroe's own UI. Plain DOM: every component is a function that returns an element. */
export { badge, dot, TONES, type Tone } from './badge';
export { button, buttonLink, iconButton, type ButtonOptions } from './button';
export { dialog, dialogActions, openDialog } from './dialog';
export { checkedOf, cx, h, valueOf, type Attrs, type Child } from './dom';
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
export { menuBody, menuCheckbox, menuDetails, menuItem, menuSeparator } from './menu';
export { tabs, type Tab } from './tabs';
export {
  toolButton,
  toolMenu,
  toolSelect,
  toolSeparator,
  type MenuItem,
  type SelectItem,
} from './toolbar';
