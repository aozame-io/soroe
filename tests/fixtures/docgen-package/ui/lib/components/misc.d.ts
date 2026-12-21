import { type RadioGroup } from './radio-group';
export interface TrapProps {
  /** Element to trap focus in */
  children: React.ReactNode;
  /** Whether the trap is active @default true */
  active?: boolean;
}
export declare function Trap({ children, active }: TrapProps): React.ReactElement;
export interface RadioProps {
  /** Radio label */
  label?: string;
}
export declare const Radio: import('react').FC<RadioProps> & {
  Group: typeof RadioGroup;
};
export declare const Combo: {
  (_props: RadioProps): import('react').JSX.Element;
  extend: (c: { stylesNames: string }) => unknown;
};
export declare namespace Trap {
  var Initial: (props: { auto?: boolean }) => null;
}
