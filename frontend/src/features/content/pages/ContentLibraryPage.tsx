import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowDownUp, ChevronRight, ExternalLink, FileText, Folder, FolderPlus, Inbox, Pencil, Play, Search, SlidersHorizontal,
  Trash2, Video, Zap,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { EmptyState, ErrorState } from '@/components/common/States'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useSchoolOptions } from '@/features/dashboard/hooks/useAnalytics'
import { ops } from '@/features/school/api'
import { FormDialog } from '@/features/school/FormDialog'
import { fmtDate, selectClass } from '@/features/school/shared'
import { errorMessage } from '@/services/http/apiError'
import { useAuthStore } from '@/store/authStore'
import { useSchoolScope } from '@/store/schoolScopeStore'
import { cn } from '@/utils/cn'
import { contentApi, type ContentItem, type Placement } from '../library/api'

const UNASSIGNED = 'unassigned'
const size = (b: number) => (b > 1_048_576 ? `${(b / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
type Sort = 'new' | 'old' | 'name'
type Dialog = { mode: 'pdf' | 'video'; classId: string | null } | { mode: 'edit'; item: ContentItem } | null

/** The YouTube thumbnail for a link, when it is one; other video links get an icon tile. */
function videoThumb(url: string | null) {
  if (!url) return null
  try {
    const u = new URL(url)
    const id = u.hostname.endsWith('youtu.be') ? u.pathname.slice(1) : u.hostname.endsWith('youtube.com') ? u.searchParams.get('v') : null
    return id && /^[\w-]{6,20}$/.test(id) ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : null
  } catch {
    return null
  }
}

function Thumb({ item }: { item: ContentItem }) {
  const src = item.kind === 'VIDEO' ? videoThumb(item.videoUrl) : null
  const [broken, setBroken] = useState(false)
  if (src && !broken) {
    return <img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="h-16 w-28 shrink-0 rounded-lg border object-cover" />
  }
  return (
    <span className={cn('flex h-16 w-28 shrink-0 items-center justify-center rounded-lg border', item.kind === 'PDF' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary')}>
      {item.kind === 'PDF' ? <FileText className="size-7" aria-hidden /> : <Play className="size-7" aria-hidden />}
    </span>
  )
}

function Pill({ children, tone = 'muted' }: { children: React.ReactNode; tone?: 'muted' | 'warn' }) {
  return <span className={cn('inline-block rounded-full px-3 py-0.5 text-xs font-medium', tone === 'warn' ? 'bg-warning-soft text-warning' : 'bg-muted text-muted-foreground')}>{children}</span>
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={on ? 'Visible to students — click to hide' : 'Hidden from students — click to show'}
      onClick={() => onChange(!on)}
      className={cn('relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-ring', on ? 'bg-primary' : 'bg-muted-foreground/40')}
    >
      <span className={cn('absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform', on && 'translate-x-4')} />
    </button>
  )
}

/** Course-content style library: class folders, then the PDFs and videos inside each, with an "Add content" panel. */
export function ContentLibraryPage() {
  const user = useAuthStore((s) => s.user)
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const canWrite = user?.permissions.includes('content:write') ?? false
  const active = useSchoolScope((s) => s.schoolId)
  const enter = useSchoolScope((s) => s.enter)
  const options = useSchoolOptions(isSuperAdmin)
  const schoolId = isSuperAdmin ? active ?? options.data?.[0]?.id ?? '' : user?.schoolId ?? ''
  const apiSchool = isSuperAdmin ? schoolId : undefined
  const queryClient = useQueryClient()

  const [folder, setFolder] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('')
  const [sort, setSort] = useState<Sort>('new')
  const [showFilters, setShowFilters] = useState(false)
  const [dialog, setDialog] = useState<Dialog>(null)
  const [bulk, setBulk] = useState(false)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [bulkClass, setBulkClass] = useState('')

  const items = useQuery({ queryKey: ['content', schoolId], queryFn: () => contentApi.list(apiSchool), enabled: Boolean(schoolId) })
  const classes = useQuery({ queryKey: ['ops', 'classes', schoolId], queryFn: () => ops.classes(apiSchool), enabled: Boolean(schoolId) && canWrite })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['content'] })
  const asPlacement = (i: ContentItem, over: Partial<Placement> & { published?: boolean } = {}) =>
    ({ title: i.title, classId: i.classId, subjectId: i.subjectId, chapter: i.chapter ?? '', published: i.published, ...over })
  const mutate = useMutation({
    mutationFn: (job: () => Promise<unknown>) => job(),
    onSuccess: refresh,
    onError: (e) => toast.error(errorMessage(e)),
  })

  const all = items.data ?? []
  const folders = useMemo(() => {
    const map = new Map<string, { id: string; label: string; items: ContentItem[] }>()
    if (canWrite) {
      map.set(UNASSIGNED, { id: UNASSIGNED, label: 'Unassigned', items: [] })
      for (const c of classes.data ?? []) map.set(c.id, { id: c.id, label: c.label, items: [] })
    }
    for (const i of all) {
      const key = i.classId ?? UNASSIGNED
      if (!map.has(key)) map.set(key, { id: key, label: i.classLabel ?? 'Unassigned', items: [] })
      map.get(key)!.items.push(i)
    }
    const unassigned = map.get(UNASSIGNED)
    map.delete(UNASSIGNED)
    const classFolders = [...map.values()].sort((x, y) => x.label.localeCompare(y.label, undefined, { numeric: true }))
    return unassigned ? [unassigned, ...classFolders] : classFolders
  }, [all, classes.data, canWrite])

  const q = search.trim().toLowerCase()
  const current = folder ? folders.find((f) => f.id === folder) : undefined
  const pool = q ? all : current?.items ?? []
  const rows = pool
    .filter((i) => (!kind || i.kind === kind) && (!q || [i.title, i.fileName, i.chapter, i.subjectName, i.classLabel].some((v) => v?.toLowerCase().includes(q))))
    .sort((a, b) => (sort === 'name' ? a.title.localeCompare(b.title) : sort === 'old' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)))
  const showFolders = !folder && !q
  const selected = rows.filter((r) => picked.has(r.id))
  const togglePick = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const endBulk = () => { setBulk(false); setPicked(new Set()) }
  const runBulk = (job: (i: ContentItem) => Promise<unknown>, done: string) =>
    mutate.mutate(async () => { await Promise.all(selected.map(job)); toast.success(done); endBulk() })

  const addPanel = canWrite && (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-2xl border bg-card p-5">
        <h2 className="mb-3 text-sm font-bold tracking-wider uppercase">Add content</h2>
        <ul className="grid gap-1">
          {([
            { label: 'Video link', icon: Video, run: () => setDialog({ mode: 'video', classId: current && current.id !== UNASSIGNED ? current.id : null }) },
            { label: 'PDF', icon: FileText, run: () => setDialog({ mode: 'pdf', classId: current && current.id !== UNASSIGNED ? current.id : null }) },
          ] as const).map(({ label, icon: Icon, run }) => (
            <li key={label}>
              <button type="button" onClick={run} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2.5 text-left text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground">
                <Icon className="size-5" aria-hidden /> {label}
              </button>
            </li>
          ))}
          <li>
            <Link to={isSuperAdmin ? '/super-admin/classes' : '/school-admin/classes'} className="flex items-center gap-3 rounded-lg px-2 py-2.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground">
              <FolderPlus className="size-5" aria-hidden /> Class folder
            </Link>
          </li>
        </ul>
        <p className="mt-3 border-t pt-3 text-xs text-muted-foreground">Folders are your classes. Add a class under Classes &amp; sections and it appears here.</p>
      </div>
    </aside>
  )

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="grid content-start gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="mr-auto text-xl font-bold">
            {folder && !q ? (
              <span className="flex items-center gap-1.5">
                <button type="button" onClick={() => { setFolder(null); endBulk() }} className="cursor-pointer text-muted-foreground hover:text-foreground">Content library</button>
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden /> {current?.label}
              </span>
            ) : 'Content library'}
          </h1>
          {isSuperAdmin && (
            <select aria-label="School" className={`${selectClass} sm:w-56`} value={schoolId} onChange={(e) => { enter(e.target.value); setFolder(null) }}>
              {(options.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input aria-label="Search" placeholder="Search" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Button variant="outline" size="icon" aria-label="Filter by type" aria-pressed={showFilters || Boolean(kind)} onClick={() => setShowFilters((v) => !v)}><SlidersHorizontal /></Button>
          <Button variant="outline" size="icon" aria-label="Change sort order" title={sort === 'new' ? 'Newest first' : sort === 'old' ? 'Oldest first' : 'A to Z'} onClick={() => setSort((s) => (s === 'new' ? 'old' : s === 'old' ? 'name' : 'new'))}><ArrowDownUp /></Button>
          {canWrite && <Button variant="outline" aria-pressed={bulk} onClick={() => (bulk ? endBulk() : setBulk(true))}><Zap /> Bulk action</Button>}
        </div>

        {showFilters && (
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">Type</span>
            {([['', 'All'], ['PDF', 'PDF'], ['VIDEO', 'Video']] as const).map(([v, l]) => (
              <button key={v} type="button" onClick={() => setKind(v)} aria-pressed={kind === v} className={cn('cursor-pointer rounded-full border px-3 py-1', kind === v ? 'border-transparent bg-primary text-primary-foreground' : 'hover:border-primary/60')}>{l}</button>
            ))}
          </div>
        )}

        {bulk && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/50 px-4 py-2.5 text-sm">
            <span className="font-medium">{selected.length} selected</span>
            <select aria-label="Move to class" className={`${selectClass} h-9 w-44`} value={bulkClass} onChange={(e) => setBulkClass(e.target.value)}>
              <option value="">Move to…</option>
              <option value={UNASSIGNED}>Unassigned</option>
              {(classes.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <Button size="sm" variant="outline" disabled={!selected.length || !bulkClass || mutate.isPending}
              onClick={() => runBulk((i) => contentApi.update(i.id, asPlacement(i, { classId: bulkClass === UNASSIGNED ? null : bulkClass })), 'Moved')}>Move</Button>
            <Button size="sm" variant="outline" disabled={!selected.length || mutate.isPending} onClick={() => runBulk((i) => contentApi.update(i.id, asPlacement(i, { published: true })), 'Shown to students')}>Show</Button>
            <Button size="sm" variant="outline" disabled={!selected.length || mutate.isPending} onClick={() => runBulk((i) => contentApi.update(i.id, asPlacement(i, { published: false })), 'Hidden from students')}>Hide</Button>
            <Button size="sm" variant="destructive" disabled={!selected.length || mutate.isPending}
              onClick={() => window.confirm(`Delete ${selected.length} item(s)?`) && runBulk((i) => contentApi.remove(i.id), 'Deleted')}>Delete</Button>
            <Button size="sm" variant="ghost" className="ml-auto" onClick={endBulk}>Done</Button>
          </div>
        )}

        {items.isError ? <ErrorState error={items.error} onRetry={() => items.refetch()} /> : items.isPending ? <Skeleton className="h-48 w-full" /> : showFolders ? (
          folders.length === 0 ? (
            <EmptyState icon={Inbox} title="Nothing is waiting" description="Nothing has been shared with your class yet." />
          ) : (
            <ul className="grid gap-3">
              {folders.map((f) => {
                const pdfs = f.items.filter((i) => i.kind === 'PDF').length
                const videos = f.items.length - pdfs
                return (
                  <li key={f.id}>
                    <button type="button" onClick={() => setFolder(f.id)} className="flex w-full cursor-pointer items-center gap-4 rounded-2xl border bg-card p-3 pr-5 text-left shadow-xs transition hover:border-primary/60 hover:shadow-md">
                      <span className="flex h-16 w-28 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: 'linear-gradient(135deg, var(--school-from, var(--primary)), var(--school-to, var(--primary)))' }}>
                        <Folder className="size-8" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{f.label}</span>
                        <span className="mb-1.5 block text-sm text-muted-foreground">{f.items.length === 0 ? 'Empty' : `${videos} ${videos === 1 ? 'Video' : 'Videos'}, ${pdfs} ${pdfs === 1 ? 'File' : 'Files'}`}</span>
                        <Pill>Folder</Pill>
                      </span>
                      <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                    </button>
                  </li>
                )
              })}
            </ul>
          )
        ) : rows.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={q || kind ? 'No matching content' : 'Nothing is waiting'}
            description={q || kind ? 'Try a different search or type.' : canWrite ? 'Use the Add content panel to put a PDF or video link in this folder.' : 'Nothing has been shared with your class yet.'}
          />
        ) : (
          <ul className="grid gap-3">
            {rows.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-3 pr-5 shadow-xs">
                {bulk && <Checkbox aria-label={`Select ${item.title}`} checked={picked.has(item.id)} onCheckedChange={() => togglePick(item.id)} />}
                <Thumb item={item} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{item.title}</p>
                  <p className="mb-1.5 flex flex-wrap gap-x-3 text-sm text-muted-foreground">
                    {q && <span>{item.classLabel ?? 'Unassigned'}</span>}
                    {item.subjectName && <span>{item.subjectName}</span>}
                    {item.chapter && <span>{item.chapter}</span>}
                    {item.sizeBytes != null && <span>{size(item.sizeBytes)}</span>}
                    <span>{fmtDate(item.createdAt.slice(0, 10))}</span>
                  </p>
                  <span className="flex gap-2"><Pill>{item.kind === 'PDF' ? 'PDF' : 'Video'}</Pill>{!item.published && <Pill tone="warn">Hidden</Pill>}</span>
                </div>
                <div className="flex items-center gap-1">
                  {canWrite && <Toggle on={item.published} label={`Visible to students: ${item.title}`} onChange={(v) => mutate.mutate(() => contentApi.update(item.id, asPlacement(item, { published: v })))} />}
                  {item.kind === 'PDF' ? (
                    <Button size="icon" variant="ghost" aria-label={`Open ${item.title}`} onClick={() => contentApi.openFile(item.id).catch((e) => toast.error(errorMessage(e)))}><ExternalLink /></Button>
                  ) : (
                    <Button size="icon" variant="ghost" asChild aria-label={`Watch ${item.title}`}><a href={item.videoUrl ?? '#'} target="_blank" rel="noopener noreferrer"><Play /></a></Button>
                  )}
                  {canWrite && (
                    <>
                      <Button size="icon" variant="ghost" aria-label={`Edit ${item.title}`} onClick={() => setDialog({ mode: 'edit', item })}><Pencil /></Button>
                      <Button size="icon" variant="ghost" aria-label={`Delete ${item.title}`} onClick={() => window.confirm(`Delete "${item.title}"?`) && mutate.mutate(() => contentApi.remove(item.id))}><Trash2 /></Button>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {addPanel}
      {dialog && <ItemDialog dialog={dialog} schoolId={schoolId} apiSchool={apiSchool} onClose={() => setDialog(null)} onDone={refresh} />}
    </div>
  )
}

function ItemDialog({ dialog, schoolId, apiSchool, onClose, onDone }: {
  dialog: NonNullable<Dialog>; schoolId: string; apiSchool?: string; onClose: () => void; onDone: () => Promise<unknown>
}) {
  const editing = dialog.mode === 'edit' ? dialog.item : null
  const classes = useQuery({ queryKey: ['ops', 'classes', schoolId], queryFn: () => ops.classes(apiSchool), enabled: Boolean(schoolId) })
  const subjects = useQuery({ queryKey: ['ops', 'subjects', schoolId], queryFn: () => ops.subjects(apiSchool), enabled: Boolean(schoolId) })
  const [title, setTitle] = useState(editing?.title ?? '')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [classId, setClassId] = useState(editing?.classId ?? (dialog.mode === 'edit' ? '' : dialog.classId ?? ''))
  const [subjectId, setSubjectId] = useState(editing?.subjectId ?? '')
  const [chapter, setChapter] = useState(editing?.chapter ?? '')
  const [error, setError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: () => {
      const p: Placement = { title: title.trim(), classId: classId || null, subjectId: subjectId || null, chapter: chapter.trim() }
      if (dialog.mode === 'edit') return contentApi.update(dialog.item.id, p)
      if (dialog.mode === 'video') return contentApi.addVideo(url.trim(), p, apiSchool)
      return contentApi.uploadPdf(file!, p, apiSchool)
    },
    onSuccess: async () => { toast.success(editing ? 'Saved' : 'Added'); await onDone(); onClose() },
    onError: (e) => setError(errorMessage(e)),
  })

  const submit = () => {
    if (dialog.mode === 'pdf' && !file) return setError('Choose a PDF file')
    if (dialog.mode === 'video' && !url.trim()) return setError('Paste the video link')
    if (!title.trim()) return setError('Enter a title')
    setError(null)
    save.mutate()
  }

  return (
    <FormDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={dialog.mode === 'edit' ? 'Move or rename' : dialog.mode === 'video' ? 'Add video link' : 'Upload PDF'}
      description={dialog.mode === 'pdf' ? 'PDF only, up to 25 MB.' : dialog.mode === 'video' ? 'A YouTube, Drive or any https video link.' : undefined}
      submitLabel={dialog.mode === 'edit' ? 'Save' : dialog.mode === 'video' ? 'Add video' : 'Upload'}
      pending={save.isPending}
      error={error}
      onSubmit={submit}
    >
      {dialog.mode === 'pdf' && (
        <label className="grid gap-1.5 text-sm font-medium">PDF file
          <input type="file" accept="application/pdf,.pdf" className={selectClass} onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); if (f && !title) setTitle(f.name.replace(/\.pdf$/i, '')) }} />
        </label>
      )}
      {dialog.mode === 'video' && (
        <label className="grid gap-1.5 text-sm font-medium">Video link
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" inputMode="url" />
        </label>
      )}
      <label className="grid gap-1.5 text-sm font-medium">Title
        <Input value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">Class
          <select className={selectClass} value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Unassigned</option>
            {(classes.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Subject
          <select className={selectClass} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">No subject</option>
            {(subjects.data ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
      </div>
      <label className="grid gap-1.5 text-sm font-medium">Chapter <span className="font-normal text-muted-foreground">(optional)</span>
        <Input value={chapter} maxLength={120} onChange={(e) => setChapter(e.target.value)} placeholder="e.g. Chapter 3 – Fractions" />
      </label>
    </FormDialog>
  )
}
