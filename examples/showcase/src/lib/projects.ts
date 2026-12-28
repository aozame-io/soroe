/** The team's projects, used by the components and the stories. */
export const PHASES = ['planning', 'building', 'launched'] as const;
export type Phase = (typeof PHASES)[number];
export type Project = {
  id: 'website' | 'mobile' | 'onboarding' | 'search';
  phase: Phase;
  /** Tasks that are not done yet */
  tasksLeft: number;
  archived: boolean;
  /** Color of the cover */
  color: string;
};

export const projects: Project[] = [
  { id: 'website', phase: 'planning', tasksLeft: 14, archived: false, color: '#d3d8e1' },
  { id: 'mobile', phase: 'building', tasksLeft: 9, archived: false, color: '#9aa3b4' },
  { id: 'onboarding', phase: 'launched', tasksLeft: 3, archived: false, color: '#3f4657' },
  { id: 'search', phase: 'planning', tasksLeft: 6, archived: true, color: '#e2e5eb' },
];

/** `42 hr`, in the words of the language */
export const hours = (amount: number, locale = 'en'): string =>
  new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'hour',
    maximumFractionDigits: 1,
  }).format(amount);

/** Hours a person still has this week */
export type FreeTime = { id: string; name: string; left: number };

export const workload: FreeTime[] = [
  { id: 'aiko', name: 'Aiko Tanaka', left: 12 },
  { id: 'ben', name: 'Ben Carter', left: 4 },
  { id: 'chloe', name: 'Chloé Martin', left: 16 },
  { id: 'daniel', name: 'Daniel Kim', left: 0 },
];

/** Tasks done each week, oldest first */
export const weeklyDone = [
  5, 6, 6, 7, 7, 8, 8, 7, 9, 10, 9, 11, 11, 10, 12, 12, 11, 13, 13, 14, 14, 15, 16, 15,
];
