import { Badge, Card, Muted } from '@najimu/ui/react';
import { useTranslation } from 'react-i18next';

import type { Project } from '../lib/projects';
import { Button } from './Button';
import { ProjectCover } from './ProjectCover';

export type ProjectCardProps = { project: Project; onPin?: (id: Project['id']) => void };

/** One project of the team, in the language of the Locale menu. */
export function ProjectCard({ project, onPin }: ProjectCardProps) {
  const { t } = useTranslation();
  return (
    <Card
      role="article"
      className="project"
      aria-label={t(project.id)}
      title={t(project.id)}
      level={2}
      footer={
        <div className="project__foot">
          <strong>{t('tasksLeft', { left: project.tasksLeft })}</strong>
          <Button
            label={project.archived ? t('archived') : t('pin')}
            variant="primary"
            size="small"
            disabled={project.archived}
            onClick={() => onPin?.(project.id)}
          />
        </div>
      }
    >
      <ProjectCover art={project.id} color={project.color} />
      <p>
        <Badge>{t(project.phase)}</Badge>
      </p>
      <Muted>{t(`${project.id}Notes`)}</Muted>
    </Card>
  );
}
