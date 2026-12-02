import { ArrowLeft } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../../shared/api/index'
import { ErrorMessage } from '../../shared/ui/error-message/index'
import { RichText } from '../../shared/ui/rich-text'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout/index'
import { studyActivityEvent } from '../../entities/student/goal'

import { groupChapters, type ChapterPlacement } from '../../entities/chapter/syllabus'

type Catalog = { chapters: (ChapterPlacement & { code: string; title: string })[]; sittings: { key: string; name: string }[] }
type Recall = { id: string; stem: string; topic: string; options: string[]; correct?: number; explanation?: string; why?: string[]; sitting: string; number: number; pearl?: string; trick?: string; keyCheck?: string; alsoIn?: string[] }
type Page = { items: Recall[]; total: number; offset: number; limit: number }
type Progress = { id: string; correct: boolean | null; attempts: number; box: number; dueAt: number }
type RecallFeedback = Progress & { answer: number; explanation: string }

function RecallExercise({ item, source, onAnswer }: { item: Recall; source: string; onAnswer: (feedback: RecallFeedback) => void }) {
  const [selected, setSelected] = useState<number>()
  const [feedback, setFeedback] = useState<RecallFeedback>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (selected === undefined) return
    setBusy(true); setError('')
    try {
      const result = await api<RecallFeedback>(`/student/recall-progress/${source}/${encodeURIComponent(item.id)}/answer`, { method: 'POST', body: JSON.stringify({ selected }) }, false, true)
      setFeedback(result); onAnswer(result)
      window.dispatchEvent(new Event(studyActivityEvent))
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to save the recall answer.') }
    finally { setBusy(false) }
  }
  return <form onSubmit={submit}>
    <fieldset disabled={busy || Boolean(feedback)}><legend>Choose one answer</legend>{item.options.map((option, index) => <label className="practice-option" key={index}>
      <input type="radio" name={item.id} checked={selected === index} onChange={() => setSelected(index)}/><span className="option-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>
    </label>)}</fieldset>
    <ErrorMessage text={error}/>
    {feedback ? <p role="status"><strong>{feedback.correct ? 'Correct.' : `Correct answer: ${item.options[feedback.answer]}.`}</strong> <RichText text={feedback.explanation}/></p> :
      <button className="screen-button" disabled={busy || selected === undefined}>Check answer</button>}
  </form>
}

export function RecallBank({ bank }: { bank?: 'recall' | 'fawzia' }) {
  const params = useParams()
  const source = bank ?? params.source
  const [chapter, setChapter] = useState('')
  const [sitting, setSitting] = useState('')
  const [offset, setOffset] = useState(0)
  const [catalog, setCatalog] = useState<Catalog>()
  const [page, setPage] = useState<Page>()
  const [error, setError] = useState('')
  const [catalogError, setCatalogError] = useState('')
  const [mode, setMode] = useState<'practice' | 'study' | 'cards'>('practice')
  const [progress, setProgress] = useState<Progress[]>([])
  const [revealed, setRevealed] = useState<string>()
  const [reviewing, setReviewing] = useState(false)
  const validSource = source === 'recall' || source === 'fawzia'
  useEffect(() => { setChapter(''); setSitting(''); setOffset(0); setCatalog(undefined) }, [source])
  useEffect(() => {
    if (!validSource) return
    const controller = new AbortController()
    setCatalogError('')
    api<Catalog>('/student/handover/recall-catalog?source=' + encodeURIComponent(source), { signal: controller.signal }, false, true)
      .then(setCatalog).catch((e: unknown) => { if (!controller.signal.aborted) setCatalogError(e instanceof Error ? e.message : 'Unable to load recall filters.') })
    api<Progress[]>('/student/recall-progress/' + source, { signal: controller.signal }, false, true)
      .then(setProgress).catch((error: Error) => { if (!controller.signal.aborted) setCatalogError(error.message) })
    return () => controller.abort()
  }, [source, validSource])
  useEffect(() => {
    if (!validSource) return
    const controller = new AbortController()
    setPage(undefined); setError('')
    setRevealed(undefined)
    if (mode === 'cards') {
      api<Recall[]>('/student/recall-progress/' + source + '/review', { signal: controller.signal }, false, true)
        .then(items => setPage({ items, total: items.length, offset: 0, limit: 20 }))
        .catch((error: Error) => { if (!controller.signal.aborted) setError(error.message) })
      return () => controller.abort()
    }
    const query = new URLSearchParams({ source, offset: String(offset), mode })
    if (chapter) query.set('chapter', chapter)
    if (sitting) query.set('sitting', sitting)
    api<Page>('/student/handover/recalls?' + query, { signal: controller.signal }, false, true)
      .then(setPage).catch((e: unknown) => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Unable to load recall questions.') })
    return () => controller.abort()
  }, [source, validSource, chapter, sitting, offset, mode])
  async function grade(id: string, grade: number) {
    setReviewing(true); setError('')
    try {
      const result = await api<{ dueAt: number; box: number }>(`/student/recall-progress/${source}/${encodeURIComponent(id)}/grade`, { method: 'POST', body: JSON.stringify({ grade }) }, false, true)
      setPage(current => current && { ...current, items: current.items.filter(item => item.id !== id) })
      setProgress(current => current.map(item => item.id === id ? { ...item, ...result } : item))
      setRevealed(undefined)
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to update your review schedule.') }
    finally { setReviewing(false) }
  }
  if (!validSource) return <ScreenLayout><p>Unknown recall bank.</p><Link to="/app/resources">Learning resources</Link></ScreenLayout>
  return <ScreenLayout>
    <p><Link to="/app/resources"><Icon icon={ArrowLeft}/> Learning resources</Link></p>
    <h1>{source === 'recall' ? 'Recall questions' : 'Fawzia questions'}</h1>
    <p>{progress.length} studied · {progress.filter(item => item.correct).length} correct on last attempt · {progress.filter(item => item.dueAt <= Date.now()).length} cards due</p>
    <div className="workspace-actions" role="group" aria-label="Recall study mode">
      {([['practice', 'Practise'], ['study', 'Read explanations'], ['cards', 'Review flashcards']] as const).map(([value, label]) => <button className={mode === value ? 'screen-button' : 'outline-button'} aria-pressed={mode === value} key={value} onClick={() => { setMode(value); setOffset(0) }}>{label}</button>)}
    </div>
    {mode !== 'cards' && <label>Chapter <select value={chapter} onChange={event => { setChapter(event.target.value); setOffset(0) }}><option value="">All chapters</option>
      {groupChapters(catalog?.chapters ?? []).flatMap(paper => paper.groups.map(group => <optgroup key={paper.paper + group.id} label={paper.paper ? 'Paper ' + paper.paper + ' · ' + group.label : paper.label}>
        {group.chapters.map(item => <option key={item.code} value={item.code}>{item.title}</option>)}
      </optgroup>))}
    </select></label>}
    {mode !== 'cards' && source === 'recall' && <label>Sitting <select value={sitting} onChange={event => { setSitting(event.target.value); setOffset(0) }}><option value="">All sittings</option><option value="bank">Recall bank</option>{catalog?.sittings.map(item => <option key={item.key} value={item.key}>{item.name}</option>)}</select></label>}
    <ErrorMessage text={catalogError}/>
    <ErrorMessage text={error}/>
    {!page && !error ? <LoadingState label="Loading questions..."/> : page && <>
      <p>{mode === 'cards' ? page.items.length ? `${page.items.length} cards in this review set` : 'No flashcards due. Practise questions to build your deck.' : page.total ? `${page.offset + 1}–${Math.min(page.offset + page.items.length, page.total)} of ${page.total}` : 'No questions match these filters.'}</p>
      {(mode === 'cards' ? page.items.slice(0, 1) : page.items).map(item => <article className="screen-card workspace-section public-question" key={item.id}>
        <p>{item.topic}{item.sitting ? ` · ${item.sitting}` : ''}{item.number ? ` · Question ${item.number}` : ''}</p>
        <h2>{item.stem}</h2>
        {mode === 'practice' && <RecallExercise item={item} source={source} onAnswer={answer => setProgress(current => [...current.filter(item => item.id !== answer.id), answer])}/>}
        {mode === 'study' && item.correct !== undefined && <><ol type="A">{item.options.map((option, index) => <li key={index}>{option}</li>)}</ol><details><summary>Show answer and explanation</summary>
          <p><strong>Answer: {String.fromCharCode(65 + item.correct)}. {item.options[item.correct]}</strong></p><p>{item.explanation && <RichText text={item.explanation}/>}</p>
          {item.why?.some(Boolean) && <ul>{item.why.map((reason, index) => reason && <li key={index}>{String.fromCharCode(65 + index)}: {reason}</li>)}</ul>}
          {item.pearl && <p><strong>Pearl:</strong> {item.pearl}</p>}{item.trick && <p><strong>Trick:</strong> {item.trick}</p>}{item.keyCheck && <p><strong>Key check:</strong> {item.keyCheck}</p>}{Boolean(item.alsoIn?.length) && <p>Also in: {item.alsoIn?.join(', ')}</p>}
        </details></>}
        {mode === 'cards' && item.correct !== undefined && (revealed === item.id ? <>
          <p><strong>{item.options[item.correct]}</strong> · {item.explanation && <RichText text={item.explanation}/>}</p>
          <div className="workspace-actions">{['Again', 'Hard', 'Good', 'Easy'].map((rating, index) => <button key={rating} className="outline-button" disabled={reviewing} onClick={() => void grade(item.id, index)}>{rating}</button>)}</div>
        </> : <button className="screen-button" onClick={() => setRevealed(item.id)}>Flip card</button>)}
      </article>)}
      {mode !== 'cards' && <p><button className="outline-button" type="button" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - page.limit))}>Previous</button>{' '}<button className="outline-button" type="button" disabled={offset + page.limit >= page.total} onClick={() => setOffset(offset + page.limit)}>Next</button></p>}
    </>}
  </ScreenLayout>
}
