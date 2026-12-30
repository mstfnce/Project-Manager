import { Pencil, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { statusColors, statusLabels } from '@/components/ProjectCard'
import type { ProjectResponse } from '@/types/project'

interface ProjectRowProps {
  project: ProjectResponse
  onEdit: (project: ProjectResponse) => void
  onDelete: (project: ProjectResponse) => void
}

// ProjectCard'in liste gorunumundeki karsiligi: ayni veri, tek satirda.
export function ProjectRow({ project, onEdit, onDelete }: ProjectRowProps) {
  const completionPercent =
    project.taskCount === 0
      ? 0
      : Math.round((project.completedTaskCount / project.taskCount) * 100)

  return (
    // Butonlar Link'in icinde degil yaninda - <a> icine <button> koymak gecersiz
    // HTML, ayrica kartta oldugu gibi tiklamayi durdurmaya gerek kalmiyor.
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm transition-shadow hover:shadow-md">
      <Link to={`/projects/${project.id}`} className="flex min-w-0 flex-1 items-center gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[14px] font-extrabold text-heading">{project.name}</h3>
          <p className="truncate text-[12px] text-muted-foreground">{project.description}</p>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${statusColors[project.status]}`}
        >
          {statusLabels[project.status]}
        </span>

        {/* Dar ekranda ilerleme cubugu gizli - isim ve durum oncelikli. */}
        <div className="hidden w-44 shrink-0 md:block">
          <div className="mb-1 flex justify-between text-[11.5px] font-bold text-muted-foreground">
            <span>
              {project.completedTaskCount}/{project.taskCount} görev
            </span>
            <span className="text-heading">%{completionPercent}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-accent">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={() => onEdit(project)}
        title="Projeyi düzenle"
        aria-label="Projeyi düzenle"
        className="shrink-0 text-faint hover:text-foreground"
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        onClick={() => onDelete(project)}
        title="Projeyi sil"
        aria-label="Projeyi sil"
        className="shrink-0 text-faint hover:text-destructive"
      >
        <Trash2 className="size-3.5" />
      </button>
    </div>
  )
}
