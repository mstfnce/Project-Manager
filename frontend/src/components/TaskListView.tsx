import { lang, locale, t, pick } from '@/lib/i18n'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Check, ChevronDown, Minus, Plus, Search, X } from 'lucide-react'
import { createTask } from '@/api/tasks'
import { priorityLabels } from '@/components/TaskCard'
import { useUpdateTaskStatus } from '@/hooks/useUpdateTaskStatus'
import { matchesSearch } from '@/lib/search'
import type { TaskResponse, TaskStatus } from '@/types/task'

// Liste, ROADMAP.md'nin okunusunu taklit ediyor: ana gorevler satir ya da
// baslik, alt gorevler girintili. Bitenler acik islerin arasindan cikip ayri
// bir bolume gidiyor: genis ekranda sagda, darda altta. Kutunun dort hali var,
// markdown'daki [ ] / [x] / [~] gibi.
function StatusBox({ task, onToggle }: { task: TaskResponse; onToggle: () => void }) {
  const styles: Record<TaskStatus, string> = {
    Todo: 'border-faint hover:border-primary',
    InProgress: 'border-primary text-primary',
    Blocked: 'border-destructive text-destructive',
    Done: 'border-primary bg-primary text-primary-foreground',
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={task.status === 'Done' ? true : task.status === 'InProgress' ? 'mixed' : false}
      aria-label={pick(task.title, task.titleEn)}
      onClick={onToggle}
      className={`mt-[3px] grid size-4 shrink-0 place-items-center rounded-[4px] border-[1.5px] ${styles[task.status]}`}
    >
      {task.status === 'Done' && <Check className="size-3" strokeWidth={3} />}
      {task.status === 'InProgress' && <Minus className="size-3" strokeWidth={3} />}
      {task.status === 'Blocked' && <X className="size-3" strokeWidth={3} />}
    </button>
  )
}

// Basligin yanindaki sessiz notlar. Her satira renkli rozet koymak listeyi
// gurultulu yapiyordu: sadece dikkat isteyenler yaziliyor.
function TaskMeta({ task }: { task: TaskResponse }) {
  if (task.status === 'Done') return null

  const isUrgent = task.priority === 'High' || task.priority === 'Critical'

  return (
    <>
      {task.status === 'InProgress' && <span className="ml-2 text-xs text-brand">{t('devam ediyor')}</span>}
      {task.status === 'Blocked' && <span className="ml-2 text-xs text-destructive">{t('bloke')}</span>}
      {isUrgent && (
        <span className="ml-2 text-xs font-semibold text-tone-amber-fg">
          {t('{priority} öncelik', { priority: priorityLabels[task.priority].toLocaleLowerCase(lang) })}
        </span>
      )}
      {task.dueDate && (
        <span className="ml-2 text-xs text-muted-foreground">
          {new Date(task.dueDate).toLocaleDateString(locale)}
        </span>
      )}
    </>
  )
}

interface TaskLineProps {
  task: TaskResponse
  onToggle: (task: TaskResponse) => void
  isHeading?: boolean
}

function TaskLine({ task, onToggle, isHeading = false }: TaskLineProps) {
  return (
    <div className="flex min-w-0 flex-1 items-start gap-3">
      <StatusBox task={task} onToggle={() => onToggle(task)} />
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm leading-[1.6]">
          <span
            className={
              task.status === 'Done'
                ? 'text-muted-foreground line-through decoration-faint'
                : isHeading
                  ? 'font-bold text-heading'
                  : 'text-foreground'
            }
          >
            {pick(task.title, task.titleEn)}
          </span>
          <TaskMeta task={task} />
        </p>
        {task.description && (
          <p className="max-w-[80ch] whitespace-pre-line text-[13px] leading-relaxed text-muted-foreground">
            {pick(task.description, task.descriptionEn)}
          </p>
        )}
      </div>
    </div>
  )
}

// Alt gorevi olan basligin yanindaki kucuk halka: kacta kaci bitti.
function ProgressRing({ done, total }: { done: number; total: number }) {
  const circumference = 2 * Math.PI * 7

  return (
    <span className="flex items-center gap-2 text-xs font-semibold tabular-nums text-muted-foreground">
      {done}/{total}
      <svg viewBox="0 0 18 18" className="size-[18px] -rotate-90" aria-hidden="true">
        <circle cx="9" cy="9" r="7" fill="none" strokeWidth="2.5" className="stroke-accent" />
        <circle
          cx="9"
          cy="9"
          r="7"
          fill="none"
          strokeWidth="2.5"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - done / total)}
          className="stroke-primary transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none"
        />
      </svg>
    </span>
  )
}

interface MainTaskBlockProps {
  task: TaskResponse
  // Ekranda gosterilecek acik alt gorevler (filtreden gecenler).
  openSubTasks: TaskResponse[]
  doneCount: number
  totalCount: number
  projectId: number
  onToggle: (task: TaskResponse) => void
}

function MainTaskBlock({
  task,
  openSubTasks,
  doneCount,
  totalCount,
  projectId,
  onToggle,
}: MainTaskBlockProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [title, setTitle] = useState('')
  const queryClient = useQueryClient()
  const isSection = totalCount > 0

  function closeInput() {
    setIsAdding(false)
    setTitle('')
  }

  function startAdding() {
    setIsCollapsed(false)
    setIsAdding(true)
  }

  // Alt gorevde sadece baslik var, modal acmadan "yaz + Enter" yeterli.
  function handleSubmit() {
    const trimmed = title.trim()
    closeInput()
    if (!trimmed) return

    createTask(projectId, { title: trimmed, priority: 'Medium', parentTaskId: task.id }).then(() => {
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] })
    })
  }

  return (
    <li className="border-b border-border py-2 last:border-b-0">
      <div className="group flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/60">
        <TaskLine task={task} onToggle={onToggle} isHeading={isSection} />

        <button
          type="button"
          onClick={startAdding}
          title={t('Alt görev ekle')}
          aria-label={t('{title} için alt görev ekle', { title: pick(task.title, task.titleEn) })}
          className="mt-0.5 grid size-5 shrink-0 place-items-center rounded text-faint opacity-0 hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
        >
          <Plus className="size-4" />
        </button>

        {isSection && (
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-expanded={!isCollapsed}
            aria-label={t('{title} alt görevleri', { title: pick(task.title, task.titleEn) })}
            className="flex shrink-0 items-center gap-2 rounded text-faint hover:text-foreground"
          >
            <ProgressRing done={doneCount} total={totalCount} />
            <ChevronDown
              className={`size-4 transition-transform motion-reduce:transition-none ${isCollapsed ? '-rotate-90' : ''}`}
            />
          </button>
        )}
      </div>

      {!isCollapsed && (openSubTasks.length > 0 || isAdding) && (
        // Soldaki ince cizgi, markdown onizlemesindeki girinti kilavuzu.
        <ul className="mb-1 ml-4 border-l border-border pl-5">
          {openSubTasks.map((subTask) => (
            <li key={subTask.id} className="flex rounded-lg px-2 py-1.5 hover:bg-muted/60">
              <TaskLine task={subTask} onToggle={onToggle} />
            </li>
          ))}
          {isAdding && (
            <li className="px-2 py-1">
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSubmit()
                  if (e.key === 'Escape') closeInput()
                }}
                // Baska yere tiklayinca da eklensin, Enter sart olmasin.
                onBlur={handleSubmit}
                placeholder={t('Alt görev başlığı...')}
                aria-label={t('Alt görev başlığı')}
                className="w-full border-b border-border bg-transparent py-0.5 text-sm text-foreground outline-none focus:border-primary"
              />
            </li>
          )}
        </ul>
      )}
    </li>
  )
}

type Filter = 'all' | 'inProgress' | 'blocked' | 'urgent'

const filters: { value: Filter; label: string; matches: (task: TaskResponse) => boolean }[] = [
  { value: 'all', label: t('Tümü'), matches: () => true },
  { value: 'inProgress', label: t('Devam eden'), matches: (t) => t.status === 'InProgress' },
  { value: 'blocked', label: t('Bloke'), matches: (t) => t.status === 'Blocked' },
  {
    value: 'urgent',
    label: t('Yüksek öncelik'),
    matches: (t) => t.priority === 'High' || t.priority === 'Critical',
  },
]

// Tamamlananlar listesinin ilk acilista gosterdigi satir sayisi.
const DONE_PREVIEW = 8

interface TaskListViewProps {
  tasks: TaskResponse[]
  projectId: number
  // Sayfanin altindaki "Görev ekle" satiri ust sayfadaki modali aciyor.
  onAddTask: () => void
}

export function TaskListView({ tasks, projectId, onAddTask }: TaskListViewProps) {
  const statusMutation = useUpdateTaskStatus(projectId)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [showAllDone, setShowAllDone] = useState(false)

  // Listede tiklama sadece "yapildi / yapilmadi" degistiriyor; devam ediyor ve
  // bloke durumlarini vermek Kanban'in isi.
  function toggleDone(task: TaskResponse) {
    const newStatus: TaskStatus = task.status === 'Done' ? 'Todo' : 'Done'
    statusMutation.mutate({ id: task.id, status: newStatus })
  }

  const openTasks = tasks.filter((task) => task.status !== 'Done')
  const activeFilter = filters.find((f) => f.value === filter)!
  const matchesText = (task: TaskResponse) =>
    matchesSearch(search, [task.title, task.description, task.titleEn, task.descriptionEn])
  const isFiltering = search.trim() !== '' || filter !== 'all'

  const blocks = tasks
    .filter((task) => task.parentTaskId === null)
    .map((task) => {
      const subTasks = tasks.filter((sub) => sub.parentTaskId === task.id)
      // Arama basligi buluyorsa altindakilerin hepsi gorunsun.
      const openSubTasks = subTasks.filter(
        (sub) =>
          sub.status !== 'Done' &&
          activeFilter.matches(sub) &&
          (matchesText(sub) || matchesText(task)),
      )
      const selfMatches = activeFilter.matches(task) && matchesText(task)
      // Biten baslik, altinda acik is kaldiysa listede kalmaya devam ediyor.
      const hasOpenWork = task.status !== 'Done' || subTasks.some((sub) => sub.status !== 'Done')

      return {
        task,
        openSubTasks,
        doneCount: subTasks.filter((sub) => sub.status === 'Done').length,
        totalCount: subTasks.length,
        visible: hasOpenWork && (selfMatches || openSubTasks.length > 0),
      }
    })
    .filter((block) => block.visible)

  // En son biten en ustte.
  const doneTasks = tasks
    .filter((task) => task.status === 'Done' && matchesText(task))
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  const shownDone = showAllDone ? doneTasks : doneTasks.slice(0, DONE_PREVIEW)

  return (
    <div className="@container">
      <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
            <label className="flex min-w-[180px] flex-1 items-center gap-2 text-faint">
              <Search className="size-4 shrink-0" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('Görevlerde ara...')}
                aria-label={t('Görevlerde ara')}
                className="w-full bg-transparent py-1 text-sm text-foreground outline-none placeholder:text-faint"
              />
            </label>

            <div className="flex flex-wrap gap-1">
              {filters.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFilter(option.value)}
                  aria-pressed={filter === option.value}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    filter === option.value
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {option.label}
                  <span className="ml-1.5 tabular-nums opacity-70">
                    {openTasks.filter(option.matches).length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="px-2 py-1 sm:px-3">
            {blocks.length > 0 ? (
              <ul>
                {blocks.map(({ task, openSubTasks, doneCount, totalCount }) => (
                  <MainTaskBlock
                    key={task.id}
                    task={task}
                    openSubTasks={openSubTasks}
                    doneCount={doneCount}
                    totalCount={totalCount}
                    projectId={projectId}
                    onToggle={toggleDone}
                  />
                ))}
              </ul>
            ) : (
              <p className="px-2 py-8 text-center text-sm text-muted-foreground">
                {isFiltering ? t('Bu filtreye uyan açık görev yok.') : t('Açık görev kalmadı.')}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onAddTask}
            className="flex w-full items-center gap-3 border-t border-border px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground sm:px-5"
          >
            <Plus className="size-4" />
            {t('Görev ekle')}
          </button>
        </section>

        <aside
          aria-label={t('Tamamlanan görevler')}
          className="rounded-2xl bg-muted/60 px-4 py-4"
        >
          <h2 className="mb-2 flex items-baseline justify-between text-sm font-bold text-heading">
            {t('Tamamlananlar')}
            <span className="text-xs tabular-nums text-muted-foreground">{doneTasks.length}</span>
          </h2>

          {doneTasks.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">
              {search ? t('Aramaya uyan yok.') : t('Henüz biten görev yok.')}
            </p>
          ) : (
            <ul className="flex flex-col gap-2.5">
              {shownDone.map((task) => (
                <li key={task.id} className="flex items-start gap-3">
                  <StatusBox task={task} onToggle={() => toggleDone(task)} />
                  <p className="min-w-0 break-words text-[13px] leading-relaxed text-muted-foreground">
                    {pick(task.title, task.titleEn)}
                  </p>
                </li>
              ))}
            </ul>
          )}

          {doneTasks.length > DONE_PREVIEW && (
            <button
              type="button"
              onClick={() => setShowAllDone(!showAllDone)}
              className="mt-3 text-xs font-semibold text-brand hover:underline"
            >
              {showAllDone ? t('Daha az göster') : t('{count} tane daha göster', { count: doneTasks.length - DONE_PREVIEW })}
            </button>
          )}
        </aside>
      </div>
    </div>
  )
}
