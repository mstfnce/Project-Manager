import { t } from '@/lib/i18n'
import { zodResolver } from '@hookform/resolvers/zod'
import { FolderPlus, X } from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { createProject, updateProject } from '@/api/projects'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { statusLabels } from '@/components/ProjectCard'
import type { ProjectResponse, ProjectStatus } from '@/types/project'

const statusOptions: ProjectStatus[] = ['Planning', 'Active', 'Paused', 'Completed', 'Archived']

const projectFormSchema = z.object({
  name: z.string().min(1, t('Proje adı boş olamaz')),
  description: z.string().optional(),
  nameEn: z.string().optional(),
  descriptionEn: z.string().optional(),
  repositoryUrl: z.string().url(t('Geçerli bir URL girin')).optional().or(z.literal('')),
  // Sadece duzenleme modunda kullanilir - olusturma sirasinda backend her
  // zaman Planning atiyor, bu yuzden formda gorunmuyor bile.
  status: z.enum(statusOptions).optional(),
})

type ProjectFormValues = z.infer<typeof projectFormSchema>

interface ProjectFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Doluysa "duzenle" modu (formu bu projenin verisiyle onceden doldurur),
  // bos/undefined ise "olustur" modu.
  project?: ProjectResponse | null
}

export function ProjectFormModal({ open, onOpenChange, project }: ProjectFormModalProps) {
  const isEditMode = !!project

  const [techStack, setTechStack] = useState<string[]>(project?.techStack ?? [])
  const [tagInput, setTagInput] = useState('')

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: project?.name ?? '',
      description: project?.description ?? '',
      nameEn: project?.nameEn ?? '',
      descriptionEn: project?.descriptionEn ?? '',
      repositoryUrl: project?.repositoryUrl ?? '',
      status: project?.status,
    },
  })

  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (values: ProjectFormValues) =>
      project
        ? updateProject(project.id, {
            name: values.name,
            description: values.description || null,
            nameEn: values.nameEn || null,
            descriptionEn: values.descriptionEn || null,
            techStack,
            repositoryUrl: values.repositoryUrl || null,
            status: values.status ?? project.status,
          })
        : createProject({
            name: values.name,
            description: values.description || null,
            nameEn: values.nameEn || null,
            descriptionEn: values.descriptionEn || null,
            techStack,
            repositoryUrl: values.repositoryUrl || null,
          }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      handleClose()
    },
  })

  function handleClose() {
    reset()
    setTechStack(project?.techStack ?? [])
    setTagInput('')
    onOpenChange(false)
  }

  function addTag(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return
    event.preventDefault()

    const value = tagInput.trim()
    if (value && !techStack.includes(value)) {
      setTechStack([...techStack, value])
    }
    setTagInput('')
  }

  function removeTag(tag: string) {
    setTechStack(techStack.filter((t) => t !== tag))
  }

  function onSubmit(values: ProjectFormValues) {
    mutation.mutate(values)
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : handleClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary">
              <FolderPlus className="size-4 text-primary-foreground" />
            </div>
            <DialogTitle>{isEditMode ? t('Projeyi Düzenle') : t('Yeni Proje Oluştur')}</DialogTitle>
          </div>
          <DialogDescription>
            {isEditMode
              ? t('Proje bilgilerini güncelleyin.')
              : t('Takımınız için yeni bir çalışma alanı ve takip akışı başlatın.')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-foreground">
              {t('Proje Adı')}
            </label>
            <Input id="name" {...register('name')} />
            {errors.name && (
              <p className="mt-1 text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="description"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              {t('Açıklama')}
            </label>
            <Textarea id="description" {...register('description')} />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-foreground">
              {t('Teknolojiler')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-muted p-2">
              {techStack.map((tech) => (
                <span
                  key={tech}
                  className="flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-xs text-foreground"
                >
                  {tech}
                  <button
                    type="button"
                    onClick={() => removeTag(tech)}
                    title={t('"{name}" teknolojisini kaldır', { name: tech })}
                    aria-label={t('"{name}" teknolojisini kaldır', { name: tech })}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={addTag}
                placeholder={t('+ Ekle')}
                className="min-w-16 flex-1 bg-transparent px-1 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="repositoryUrl"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              {t('Depo / Repo Linki')}
            </label>
            <Input id="repositoryUrl" {...register('repositoryUrl')} />
            {errors.repositoryUrl && (
              <p className="mt-1 text-sm text-destructive">{errors.repositoryUrl.message}</p>
            )}
          </div>

          {/* Durum secici sadece duzenleme modunda gorunur - backend yeni
              projeyi her zaman Planning ile baslatiyor, olusturken sormaya
              gerek yok. */}
          {isEditMode && (
            <div>
              <label htmlFor="status" className="mb-1.5 block text-sm font-medium text-foreground">
                {t('Durum')}
              </label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select items={statusLabels} value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="status" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((status) => (
                        <SelectItem key={status} value={status}>
                          {statusLabels[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}

          {/* Ingilizce alanlar istege bagli - kapali duruyor ki formu
              kalabaliklastirmasin. */}
          <details className="rounded-xl border border-border px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium text-muted-foreground">
              {t('İngilizce karşılığı (isteğe bağlı)')}
            </summary>
            <div className="mt-3 space-y-3">
              <div>
                <label htmlFor="nameEn" className="mb-1.5 block text-sm font-medium text-foreground">
                  {t('İngilizce proje adı')}
                </label>
                <Input id="nameEn" lang="en" {...register('nameEn')} />
              </div>
              <div>
                <label htmlFor="descriptionEn" className="mb-1.5 block text-sm font-medium text-foreground">
                  {t('İngilizce açıklama')}
                </label>
                <Textarea id="descriptionEn" lang="en" {...register('descriptionEn')} />
              </div>
            </div>
          </details>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={handleClose}>
              {t('İptal')}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending
                ? t('Kaydediliyor...')
                : isEditMode
                  ? t('Değişiklikleri Kaydet')
                  : t('Proje Oluştur')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
