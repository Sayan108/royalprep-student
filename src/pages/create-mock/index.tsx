import { ArrowLeft, Bone, CircleX, GraduationCap, Play, Puzzle, Target, Timer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { Attempt } from '../../entities/attempt'
import { chapterIcon, paperIcon } from '../../entities/chapter/icons'
import { groupChapters, type ChapterPlacement } from '../../entities/chapter/syllabus'
import { api } from '../../shared/api'
import { randomId } from '../../shared/id'
import { ErrorMessage } from '../../shared/ui/error-message'
import { Icon } from '../../shared/ui/icon'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'
import '../../shared/styles/mocks.css'

const filters = { all: 'All questions', new: 'Unused only', incorrect: 'Incorrectly answered', saved: 'Bookmarked' } as const
type Filter = keyof typeof filters
type Mode = 'exam' | 'tutor'
type Chapter = ChapterPlacement & Record<Filter, number> & { name: string; answered: number; correct: number }
type Inventory = { chapters: Chapter[]; limited: boolean }
const presets = [10, 25, 50, 100]
const accuracy = (chapter: Chapter) => chapter.answered ? chapter.correct / chapter.answered : 0

export function CreateMock() {
  const [params] = useSearchParams()
  const preselected = params.get('chapter')
  const quick = params.get('quick') === '10'
  const [inventory, setInventory] = useState<Inventory>()
  const [selected, setSelected] = useState<string[]>([])
  const [preset, setPreset] = useState(quick ? 10 : 25)
  const [custom, setCustom] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [mode, setMode] = useState<Mode>('tutor')
  const [requestId, setRequestId] = useState(randomId)
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [retry, setRetry] = useState(0)
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    api<Inventory>('/student/mock-inventory', { signal: controller.signal }, false, true).then(data => {
      setInventory(data)
      if (quick) {
        setSelected([...data.chapters].sort((a, b) => accuracy(a) - accuracy(b)).slice(0, 5).map(chapter => chapter.name))
        setPreset(10); setCustom(''); setMode('tutor'); setFilter('all'); setRequestId(randomId()); setError('')
      }
      else if (preselected) setSelected(data.chapters.filter(chapter => chapter.name === preselected || chapter.code === preselected).map(chapter => chapter.name))
    }).catch((failure: Error) => { if (!controller.signal.aborted) setLoadError(failure.message) })
    return () => controller.abort()
  }, [preselected, quick, retry])

  const chapters = inventory?.chapters ?? []
  const weakest = [...chapters].sort((a, b) => accuracy(a) - accuracy(b)).slice(0, 5)
  const paperGroups = groupChapters(chapters)
  const pool = chapters.filter(chapter => selected.includes(chapter.name)).reduce((total, chapter) => total + chapter[filter], 0)
  const count = custom ? Number(custom) : preset
  const canStart = Number.isInteger(count) && count >= 1 && count <= 180 && count <= pool
  const revise = () => { setRequestId(randomId()); setError('') }
  const select = (items: Chapter[]) => { setSelected(items.map(chapter => chapter.name)); revise() }
  function toggle(items: Chapter[]) {
    const names = items.map(chapter => chapter.name)
    setSelected(current => names.every(name => current.includes(name))
      ? current.filter(name => !names.includes(name))
      : [...new Set([...current, ...names])])
    revise()
  }
  async function start(event: React.FormEvent) {
    event.preventDefault()
    if (busy || !canStart) return
    setBusy(true); setError('')
    try {
      const attempt = await api<Attempt>('/student/attempts', {
        method: 'POST', body: JSON.stringify({ requestId, chapters: selected, count, filter, mode }),
      }, false, true)
      navigate((mode === 'tutor' ? '/app/practice/' : '/app/mocks/') + attempt.id, { replace: true })
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Unable to start the mock.') }
    finally { setBusy(false) }
  }

  return <ScreenLayout>
    <div className="workspace-heading">
      <p><Link to="/app/mocks"><Icon icon={ArrowLeft}/> All mocks</Link></p>
      <h1><Icon icon={Puzzle}/> Create a custom mock</h1><p>Target your weak spots. Mix any chapters from Paper 1 and Paper 2.</p>
    </div>
    <ErrorMessage text={loadError}/>
    {loadError && <button className="outline-button" type="button" onClick={() => { setLoadError(''); setRetry(value => value + 1) }}>Try again</button>}
    {!inventory && !loadError && <LoadingState label="Loading mock chapters…"/>}
    {inventory && <form className="mock-builder-layout" onSubmit={start}>
      <div className="mock-builder-main">
        <section className="screen-card">
          <div className="workspace-row"><h2>1. Chapters</h2><span className="mock-selected-count">{selected.length} selected</span></div>
          <div className="workspace-actions" role="group" aria-label="Quick select chapters">
            <button type="button" className="outline-button" disabled={busy} onClick={() => select(chapters.filter(chapter => chapter.paper === 1))}><Icon icon={paperIcon(1)}/> All Paper 1</button>
            <button type="button" className="outline-button" disabled={busy} onClick={() => select(chapters.filter(chapter => chapter.paper === 2))}><Icon icon={paperIcon(2)}/> All Paper 2</button>
            <button type="button" className="outline-button" disabled={busy} onClick={() => select(chapters.filter(chapter => chapter.group === 'anatomy'))}><Icon icon={Bone}/> All Anatomy</button>
            <button type="button" className="outline-button" disabled={busy || !weakest.length} onClick={() => select(weakest)}><Icon icon={Target}/> My 5 weakest</button>
            <button type="button" className="outline-button" disabled={busy || !selected.length} onClick={() => select([])}><Icon icon={CircleX}/> Clear all</button>
          </div>
          {!chapters.length && <p>No published questions are available yet.</p>}
          {paperGroups.map(paper => {
            const items = paper.groups.flatMap(group => group.chapters)
            return <section className="mock-builder-paper" key={paper.paper}>
              <div className="workspace-row"><h3><Icon icon={paperIcon(paper.paper)}/> {paper.label}</h3><button type="button" className="mock-builder-text-action" aria-label={`${items.every(chapter => selected.includes(chapter.name)) ? 'Clear' : 'Select all'} in ${paper.label}`} disabled={busy} onClick={() => toggle(items)}>{items.every(chapter => selected.includes(chapter.name)) ? 'Clear' : 'Select all'}</button></div>
              {paper.groups.map(group => <div className="mock-builder-subject" key={group.id}>
                <div className="workspace-row"><h4><Icon icon={chapterIcon(group.id)}/> {group.label}</h4><button type="button" className="mock-builder-text-action" aria-label={`${group.chapters.every(chapter => selected.includes(chapter.name)) ? 'Clear' : 'Select all'} in ${group.label}`} disabled={busy} onClick={() => toggle(group.chapters)}>{group.chapters.every(chapter => selected.includes(chapter.name)) ? 'Clear' : 'All'}</button></div>
                <div className="mock-chapter-grid">{group.chapters.map(chapter => <label className="mock-chapter-option" key={chapter.name}>
                  <input type="checkbox" checked={selected.includes(chapter.name)} disabled={busy} onChange={() => toggle([chapter])}/>
                  <span>{chapter.name}</span><small>{chapter.all} Qs</small>
                </label>)}</div>
              </div>)}
            </section>
          })}
        </section>
        <section className="screen-card">
          <h2>2. Which questions</h2>
          <div className="workspace-actions" role="group" aria-label="Question filter">{(Object.keys(filters) as Filter[]).map(key =>
            <button type="button" className="outline-button" key={key} disabled={busy} aria-pressed={filter === key} onClick={() => { setFilter(key); revise() }}>{filters[key]}</button>
          )}</div>
        </section>
        <section className="screen-card">
          <h2>3. How many</h2>
          <div className="workspace-actions" role="group" aria-label="Question count">{presets.map(value =>
            <button type="button" className="outline-button" key={value} disabled={busy} aria-pressed={!custom && preset === value} onClick={() => { setPreset(value); setCustom(''); revise() }}>{value}</button>
          )}
            <label className="mock-custom-count">Custom <input aria-label="Custom number of questions" type="number" min="1" max="180" disabled={busy} value={custom} onChange={event => { setCustom(event.target.value); revise() }} placeholder="Max 180"/></label>
          </div>
        </section>
        <section className="screen-card">
          <h2>4. Mode</h2>
          <div className="workspace-grid workspace-grid-two" role="group" aria-label="Mock mode">
            <button type="button" className="mock-mode" disabled={busy} aria-pressed={mode === 'tutor'} onClick={() => { setMode('tutor'); revise() }}><strong><Icon icon={GraduationCap}/> Tutor mode</strong><span>See the answer, explanation and chapter notes link after each question. No timer.</span></button>
            <button type="button" className="mock-mode" disabled={busy} aria-pressed={mode === 'exam'} onClick={() => { setMode('exam'); revise() }}><strong><Icon icon={Timer}/> Exam mode</strong><span>60 seconds per question. See answers after you submit the whole mock.</span></button>
          </div>
        </section>
      </div>
      <aside className="screen-card mock-builder-summary">
        <h2>Your mock</h2>
        <dl>
          <div><dt>Chapters</dt><dd>{selected.length}</dd></div>
          <div><dt>Question pool</dt><dd>{pool.toLocaleString('en-IN')}</dd></div>
          <div><dt>Questions</dt><dd>{Number.isInteger(count) && count > 0 ? count : '—'}</dd></div>
          <div><dt>Type</dt><dd>{filters[filter]}</dd></div>
          <div><dt>Mode</dt><dd>{mode === 'exam' ? 'Exam' : 'Tutor'}</dd></div>
          <div><dt>Time</dt><dd>{mode === 'exam' ? count + ' min' : 'No timer'}</dd></div>
        </dl>
        <p>{!selected.length ? 'Pick at least one chapter.' : !pool ? 'No questions match this filter in the selected chapters.' : !canStart
          ? `Choose between 1 and ${Math.min(180, pool)} questions, or change the selection.`
          : `${pool.toLocaleString('en-IN')} questions available in the selected chapters.`}</p>
        <ErrorMessage text={error}/>
        <button className="gold-button" disabled={busy || !canStart}><Icon icon={Play}/> {busy ? 'Preparing…' : 'Start mock'}</button>
      </aside>
    </form>}
  </ScreenLayout>
}
