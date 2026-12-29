import { Button } from '@najimu/ui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppBar, type AppBarProps } from '../components/AppBar';
import { ProjectCard } from '../components/ProjectCard';
import { PHASES, type Phase, type Project } from '../lib/projects';

export type ProjectsProps = {
  projects: Project[];
  onPin?: (id: Project['id']) => void;
  onOpen?: AppBarProps['onOpen'];
};

/** All projects of the team: filter them by phase, pin the ones you follow. */
export function Projects({ projects, onPin, onOpen }: ProjectsProps) {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase | 'all'>('all');
  const [pinned, setPinned] = useState<Project['id'][]>([]);
  const shown = projects.filter((project) => phase === 'all' || project.phase === phase);
  const isPinned = ({ id }: Project): boolean => pinned.includes(id);
  return (
    <div className="projects">
      <AppBar appName={t('app')} current="projects" onOpen={onOpen}>
        <span role="status">{`${t('pinned')} (${String(pinned.length)})`}</span>
      </AppBar>
      <main>
        <div className="projects__hero">
          <h1>{t('headline')}</h1>
          <div>
            <p>{t('lead')}</p>
            <div className="filter" role="group" aria-label={t('filter')}>
              {(['all', ...PHASES] as const).map((value) => (
                <Button
                  key={value}
                  size="s"
                  emphasis={phase === value ? 'strong' : 'normal'}
                  aria-pressed={phase === value}
                  onClick={() => {
                    setPhase(value);
                  }}
                >
                  {t(value)}
                </Button>
              ))}
            </div>
          </div>
        </div>
        <div className="projects__grid">
          {[...shown.filter(isPinned), ...shown.filter((project) => !isPinned(project))].map(
            (project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onPin={(id) => {
                  setPinned((ids) => (ids.includes(id) ? ids : [...ids, id]));
                  onPin?.(id);
                }}
              />
            ),
          )}
        </div>
      </main>
    </div>
  );
}
