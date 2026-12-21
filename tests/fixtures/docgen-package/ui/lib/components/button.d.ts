import { type BoxProps, type StylesApiProps } from '../core';
export type ButtonSize = 'sm' | 'md' | `compact-${string}` | (string & {});
export interface ButtonProps extends BoxProps, StylesApiProps<{ stylesNames: 'root' | 'label' }> {
  /** Controls button `height` @default 'sm' */
  size?: ButtonSize;
  /** Button content */
  children?: React.ReactNode;
}
/** A button. */
export declare const Button: (<C = 'button'>(
  props: import('../core').PolymorphicProps<C, ButtonProps>,
) => React.ReactElement) &
  Omit<
    import('react').FunctionComponent<
      | (ButtonProps & {
          component?: any;
        } & {
          ref?: any;
          renderRoot?: (props: any) => any;
        })
      | (ButtonProps & {
          component: React.ElementType;
          renderRoot?: (props: Record<string, any>) => any;
        })
    >,
    never
  >;
