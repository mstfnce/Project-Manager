import { t, pick } from '@/lib/i18n'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams, useSearchParams } from 'react-router-dom'
import { LayoutGrid, ListFilter, Plus, ListChecks, StickyNote } from 'lucide-react'
import { getNotesByProject } from '@/api/notes'
import { getProjectById } from '@/api/projects'
import { getTasksByProject } from '@/api/tasks'
import { KanbanBoard } from '@/components/KanbanBoard'
import { NoteFormModal } from '@/components/NoteFormModal'
import { NoteListView } from '@/components/NoteListView'
import { TaskFormModal } from '@/components/TaskFormModal'
import { TaskListView } from '@/components/TaskListView'
import type { NoteResponse } from '@/types/note'
import type { ProjectStatus } from '@/types/project'
import type { TaskResponse } from '@/types/task'

// Durum rozeti renkleri - ProjectCard'daki ile ayni hex degerler.
const statusColors: Record<ProjectStatus, string> = {
  Planning: 'bg-tone-slate text-tone-slate-fg',
  Active: 'bg-tone-blue text-tone-blue-fg',
  Paused: 'bg-tone-amber text-tone-amber-fg',
  Completed: 'bg-tone-green text-tone-green-fg',
  Archived: 'bg-tone-gray text-tone-gray-fg',
}

const statusDotColors: Record<ProjectStatus, string> = {
  Planning: 'bg-tone-slate-fg',
  Active: 'bg-brand',
  Paused: 'bg-tone-amber-fg',
  Completed: 'bg-tone-green-fg',
  Archived: 'bg-tone-gray-fg',
}

const statusLabels: Record<ProjectStatus, string> = {
  Planning: t('Planlama'),
  Active: t('Aktif'),
  Paused: t('Duraklatıldı'),
  Completed: t('Tamamlandı'),
  Archived: t('Arşivlendi'),
}

export function ProjectDetailPage() {
  // URL'den (/projects/:id) proje id'sini okur - route tanimindaki ":id"
  // ile ayni isimde olmasi gerekiyor. useParams her zaman string dondurur,
  // API cagrisi icin Number()'a ceviriyoruz.
  const { id } = useParams<{ id: string }>()
  const projectId = Number(id)

  // Global Notlar sayfasindan "Projeye git" ile gelindiginde adres
  // /projects/5?tab=notes&note=12 seklinde olur - o zaman Kanban yerine
  // dogrudan Notlar sekmesiyle acilip o not seciliyor.
  const [searchParams] = useSearchParams()
  const [view, setView] = useState<'kanban' | 'list' | 'notes'>(
    searchParams.get('tab') === 'notes' ? 'notes' : 'list',
  )

  // Gorev ekleme/duzenleme modali sayfada duruyor, cunku "Görev Ekle" butonu
  // sekmelerin yaninda - hem Kanban hem Duz Liste ayni modali kullaniyor.
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<TaskResponse | null>(null)

  // Not ekleme/duzenleme modali de ayni desende burada duruyor - ust
  // sekmenin yanindaki "Ekle" butonu Notlar sekmesindeyken bunu tetikliyor,
  // NoteListView'in kendi butonu kaldirildi (artik gereksizdi).
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<NoteResponse | null>(null)

  const { data: projectData, isLoading: isProjectLoading, error: projectError } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProjectById(projectId),
  })

  const { data: tasksData, isLoading: isTasksLoading } = useQuery({
    queryKey: ['tasks', projectId],
    queryFn: () => getTasksByProject(projectId),
  })

  // Sadece sekmedeki not sayisi rozeti icin - NoteListView de ayni anahtari
  // kullandigi icin React Query ikinci bir istek atmiyor, cache'ten donuyor.
  const { data: notesData } = useQuery({
    queryKey: ['notes', projectId],
    queryFn: () => getNotesByProject(projectId),
  })

  function handleAddTask() {
    setEditingTask(null)
    setIsTaskModalOpen(true)
  }

  function handleEditTask(task: TaskResponse) {
    setEditingTask(task)
    setIsTaskModalOpen(true)
  }

  function handleAddNote() {
    setEditingNote(null)
    setIsNoteModalOpen(true)
  }

  function handleEditNote(note: NoteResponse) {
    setEditingNote(note)
    setIsNoteModalOpen(true)
  }

  if (isProjectLoading) {
    return <div className="p-4 sm:p-8 text-muted-foreground">{t('Yükleniyor...')}</div>
  }

  if (projectError) {
    return <div className="p-4 sm:p-8 text-destructive">{t('Proje yüklenemedi.')}</div>
  }

  const project = projectData?.data
  const tasks = tasksData?.data ?? []
  const noteCount = notesData?.data.length ?? 0

  // Kanban sadece ana gorevleri gosteriyor, o yuzden mainTasks hala lazim -
  // ama tamamlanma yuzdesi ALT GOREVLER DAHIL butun gorevlerden hesaplaniyor
  // (bkz. ROADMAP, Bolum 8). Boylece bu sayfa ile Projeler listesindeki
  // kart ayni yuzdeyi gosteriyor.
  const mainTasks = tasks.filter((task) => task.parentTaskId === null)
  const doneCount = tasks.filter((task) => task.status === 'Done').length
  const completionPercent =
    tasks.length === 0 ? 0 : Math.round((doneCount / tasks.length) * 100)

  const tabs = [
    { value: 'list' as const, label: t('Yapılacaklar Listesi'), icon: ListChecks, count: tasks.length },
    { value: 'kanban' as const, label: t('Kanban'), icon: LayoutGrid, count: mainTasks.length },
    { value: 'notes' as const, label: t('Notlar'), icon: StickyNote, count: noteCount },
  ]

  return (
    <div className="p-4 sm:p-8">
      {/* Proje kimlik karti */}
      <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-heading">
              {pick(project?.name, project?.nameEn)}
            </h1>
            {project && (
              <span
                className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold ${statusColors[project.status]}`}
              >
                <span className={`size-2 rounded-full ${statusDotColors[project.status]}`} />
                {statusLabels[project.status]}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[11.5px] font-semibold text-muted-foreground">{t('Tamamlanma')}</p>
              <p className="text-base font-bold text-heading">%{completionPercent}</p>
            </div>
            <div className="h-2.5 w-28 overflow-hidden rounded-full bg-accent">
              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
          </div>
        </div>

        {project?.description && (
          <p className="max-w-4xl text-[13.5px] leading-relaxed text-muted-foreground">
            {pick(project.description, project.descriptionEn)}
          </p>
        )}

        {project && project.techStack.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-faint">
              {t('Teknolojiler:')}
            </span>
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-lg bg-muted px-2.5 py-1 text-[11.5px] font-semibold text-foreground"
              >
                {tech}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Sekme cubugu (pill grubu) + sag tarafta filtre ve Gorev Ekle */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-muted p-1.5 shadow-sm">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = view === tab.value

            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setView(tab.value)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-semibold transition-all ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-card hover:text-foreground'
                }`}
              >
                <Icon className="size-[18px]" />
                {tab.label}
                <span
                  className={`ml-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
                    isActive ? 'bg-primary-foreground/20' : 'bg-card text-muted-foreground'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-3">
          {/* Filtre kutusu sadece gorev sekmelerinde anlamli - Notlar'in
              kendi tur filtresi (Tumu/Karar/...) zaten asagida duruyor. */}
          {view === 'kanban' && (
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-[13px] font-semibold text-foreground shadow-sm">
              <ListFilter className="size-[17px] text-muted-foreground" />
              {t('Tüm Görevler')}
            </div>
          )}
          <button
            type="button"
            onClick={view === 'notes' ? handleAddNote : handleAddTask}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-[13px] font-bold text-primary-foreground shadow-sm hover:bg-primary/90"
          >
            <Plus className="size-[17px]" />
            {view === 'notes' ? t('Not Ekle') : t('Görev Ekle')}
          </button>
        </div>
      </div>

      {view === 'kanban' ? (
        isTasksLoading ? (
          <p className="text-muted-foreground">{t('Görevler yükleniyor...')}</p>
        ) : (
          <KanbanBoard
            tasks={tasks}
            projectId={projectId}
            onEditTask={handleEditTask}
            onAddTask={handleAddTask}
          />
        )
      ) : view === 'list' ? (
        isTasksLoading ? (
          <p className="text-muted-foreground">{t('Görevler yükleniyor...')}</p>
        ) : (
          <TaskListView tasks={tasks} projectId={projectId} onAddTask={handleAddTask} />
        )
      ) : (
        // NoteListView, tasks cache'inden bagimsiz kendi verisini kendi
        // icinde cekiyor - isTasksLoading burada anlamsiz.
        <NoteListView
          projectId={projectId}
          initialNoteId={Number(searchParams.get('note')) || null}
          onEditNote={handleEditNote}
        />
      )}

      {/* key={editingTask?.id ?? 'create'} - farkli bir goreve gecince ya da
          "ekle"ye donunce formun eski degerleri kalmasin diye component
          sifirdan mount ediliyor. */}
      <TaskFormModal
        key={editingTask?.id ?? 'create'}
        open={isTaskModalOpen}
        onOpenChange={setIsTaskModalOpen}
        task={editingTask}
        projectId={projectId}
      />

      <NoteFormModal
        key={editingNote?.id ?? 'create-note'}
        open={isNoteModalOpen}
        onOpenChange={setIsNoteModalOpen}
        note={editingNote}
        projectId={projectId}
      />
    </div>
  )
}
