import { useTranslation } from 'react-i18next';

import type { Project } from '../lib/projects';
import { Button } from './Button';
import { ProjectCover } from './ProjectCover';

export type ProjectCardProps = { project: Project; onPin?: (id: Project['id']) => void };

/** One project of the team, in the language of the Locale menu. */
export function ProjectCard({ project, onPin }: ProjectCardProps) {
  const { t } = useTranslation();
  return (
    <article className="card" aria-label={t(project.id)}>
      <div className="card__picture">
        <ProjectCover art={project.id} color={project.color} />
        <p className="card__phase">{t(project.phase)}</p>
      </div>
      <h2>{t(project.id)}</h2>
      <p className="card__notes">{t(`${project.id}Notes`)}</p>
      <div className="card__foot">
        <strong>{t('tasksLeft', { left: project.tasksLeft })}</strong>
        <Button
          label={project.archived ? t('archived') : t('pin')}
          variant="primary"
          size="small"
          disabled={project.archived}
          onClick={() => onPin?.(project.id)}
        />
      </div>
    </article>
  );
}
