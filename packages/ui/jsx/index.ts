/**
 * The design system for Preact, React and hono/jsx. One source; `build.ts` compiles it for each.
 * Soroe's own screens take only ./soroe.ts.
 */
export * from './soroe';
export { Card } from './lib/card';
export { FormField, type FormControl, type FormFieldProps } from './lib/formField';
export { Heading, type HeadingProps } from './lib/heading';
export { Menu, type MenuProps } from './lib/menuButton';
export { Notice, NoticeArea, type NoticeProps, type NoticeTone } from './lib/notice';
export { Progress, Spinner, type ProgressProps } from './lib/progress';
export { Stack, type StackProps } from './lib/stack';
export { Table, type TableProps } from './lib/table';
export { Disclosure, Link, type DisclosureProps, type LinkProps } from './lib/text';
