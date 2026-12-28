import type { ReactNode } from 'react';

import type { Project } from '../lib/projects';

export type ProjectCoverProps = {
  /** Which picture is on the cover */
  art: Project['id'];
  color: string;
};

/** The picture, in the accent color, 60 wide */
const PICTURES: Record<Project['id'], ReactNode> = {
  website: (
    <path d="M4 10h52v40H4zM4 21h52M11 15.5h.1M18 15.5h.1M13 30h16M13 39h10M37 30h11v11H37z" />
  ),
  mobile: <path d="M20 4h20q4 0 4 4v44q0 4-4 4H20q-4 0-4-4V8q0-4 4-4zM27 48h6M24 16h12M24 25h12" />,
  onboarding: <path d="M14 56V6M14 9q11-6 20 0t18 0v24q-9 6-18 0t-20 0" />,
  search: <path d="M44 26a18 18 0 1 1-36 0a18 18 0 1 1 36 0zM39 39l15 15" />,
};

/** The cover of a project. The further along, the darker. */
export function ProjectCover({ art, color }: ProjectCoverProps) {
  return (
    <svg className="cover" viewBox="0 0 200 130" aria-hidden="true">
      <rect width="200" height="130" rx="8" fill={color} />
      <rect x="54" y="19" width="92" height="92" rx="10" fill="#fff" />
      <g className="cover__picture" transform="translate(70 35)">
        {PICTURES[art]}
      </g>
    </svg>
  );
}
