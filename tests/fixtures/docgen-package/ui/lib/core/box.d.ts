import { type StyleProps } from './style';
export type Breakpoint = 'xs' | 'sm' | 'md';
export interface BoxProps extends StyleProps {
  /** Class added to the root element */
  className?: string | undefined;
  /** Breakpoint above which the component is hidden */
  hiddenFrom?: Breakpoint;
}
export interface StylesApiProps<Payload extends { stylesNames: string }> {
  unstyled?: boolean;
  classNames?: Partial<Record<Payload['stylesNames'], string>>;
}
