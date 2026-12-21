import type { ReactNode } from 'react';

export type CardProps = {
  title: string;
  description: string;
  footer?: ReactNode;
};

export function Card({ title, description, footer }: CardProps) {
  return (
    <article className="w-80 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{description}</p>
      {footer === undefined ? null : <div className="mt-4 flex gap-2">{footer}</div>}
    </article>
  );
}
