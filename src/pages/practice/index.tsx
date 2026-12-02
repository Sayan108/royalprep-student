import { ArrowLeft, ArrowRight, Bookmark } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { SnackbarMessage } from '../../shared/ui/snackbar'
import { LoadingState } from '../../shared/ui/loading-state'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ScreenLayout } from '../../widgets/screen-layout/index'
import { ErrorMessage } from '../../shared/ui/error-message/index'
import { RichText } from '../../shared/ui/rich-text'
import type { PracticeFeedback, PracticeQuestion } from '../../entities/question'
import { api } from '../../shared/api/index'
import { studyActivityEvent } from '../../entities/student/goal'

type SavedAnswer = PracticeFeedback & { questionId: string; questionVersion: number; selected: number }

function interleaveChapters(questions: PracticeQuestion[]): PracticeQuestion[] {
  const chapters = new Map<string, PracticeQuestion[]>()
  for (const question of questions) {
    const items = chapters.get(question.chapter) ?? []
    items.push(question)
    chapters.set(question.chapter, items)
  }
  return [...chapters.values()].flatMap(items => items.map((question, index) => ({ question, index })))
    .sort((a, b) => a.index - b.index).map(item => item.question)
}

export function Practice() {
  const [searchParams] = useSearchParams()
  const chapter = searchParams.get('chapter')
  const questionId = searchParams.get('question')
  const savedOnly = searchParams.get('saved') === '1'
  const count = Number(searchParams.get('count'))
  const custom = Number.isInteger(count) && count > 0 && count <= 100
  const filter = searchParams.get('filter')
  const [questions, setQuestions] = useState<PracticeQuestion[]>([])
  const [savedAnswers, setSavedAnswers] = useState<Record<string, SavedAnswer>>({})
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number>()
  const [feedback, setFeedback] = useState<PracticeFeedback>()
  const [explain, setExplain] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [report, setReport] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [bookmarks, setBookmarks] = useState<Set<string>>()
  const [bookmarkError, setBookmarkError] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const loadVersion = useRef(0)
  const load = useCallback(async () => {
    const request = ++loadVersion.current
    setLoading(true); setError(''); setBookmarkError('')
    try {
      const saved = api<PracticeQuestion[]>('/practice/bookmarks', {}, false, true)
      const [all, answers] = await Promise.all([
        savedOnly || (custom && filter === 'saved') ? saved : api<PracticeQuestion[]>('/practice/questions' + (chapter ? '?chapter=' + encodeURIComponent(chapter) : ''), {}, false, true),
        api<SavedAnswer[]>('/practice/answers', {}, false, true),
        saved.then(items => {
          if (request === loadVersion.current) setBookmarks(new Set(items.map(item => item.id)))
        }).catch((error: Error) => {
          if (request === loadVersion.current) setBookmarkError(error.message)
        }),
      ])
      if (request !== loadVersion.current) return
      const prior = Object.fromEntries(answers.map(answer => [answer.questionId, answer]))
      const included = new Set(searchParams.getAll('include'))
      const ordered = searchParams.get('mix') === '1' ? interleaveChapters(all) : all
      const visible = custom ? ordered.filter(item => {
        if (included.size && !included.has(item.chapter)) return false
        const answer = prior[item.id]?.questionVersion === item.version ? prior[item.id] : undefined
        if (filter === 'new') return !answer
        if (filter === 'incorrect') return answer?.isCorrect === false
        return true
      }).slice(0, count) : questionId ? all.filter(item => item.id === questionId) : all
      const first = visible[0]
      const answer = first && prior[first.id]?.questionVersion === first.version ? prior[first.id] : undefined
      setQuestions(visible); setSavedAnswers(prior); setIndex(0); setSelected(answer?.selected); setFeedback(answer)
      setExplain(false); setReporting(false); setReport(''); setMessage('')
    }
    catch (e) { if (request === loadVersion.current) { setQuestions([]); setError(e instanceof Error ? e.message : 'Unable to load practice.') } }
    finally { if (request === loadVersion.current) setLoading(false) }
  }, [chapter, count, custom, filter, questionId, savedOnly, searchParams])
  useEffect(() => { void load(); return () => { loadVersion.current++ } }, [load])
  const question = questions[index]
  async function submit() {
    if (!question || selected === undefined) return
    setBusy(true); setError('')
    try {
      const result = await api<PracticeFeedback>(`/practice/questions/${encodeURIComponent(question.id)}/answer`, { method: 'POST', body: JSON.stringify({ version: question.version, option: selected }) }, false, true)
      setFeedback(result)
      window.dispatchEvent(new Event(studyActivityEvent))
      setSavedAnswers(current => ({ ...current, [question.id]: { ...result, questionId: question.id, questionVersion: question.version, selected } }))
    }
    catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }
  async function sendReport(event: React.FormEvent) {
    event.preventDefault()
    if (!question) return
    setBusy(true); setError(''); setMessage('')
    try {
      await api(`/practice/questions/${encodeURIComponent(question.id)}/reports`, { method: 'POST', body: JSON.stringify({ version: question.version, message: report }) }, false, true)
      setReport(''); setReporting(false); setMessage('Report sent. Thank you.')
    } catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }
  function next() {
    const nextIndex = (index + 1) % questions.length
    const nextQuestion = questions[nextIndex]
    const answer = nextQuestion && savedAnswers[nextQuestion.id]?.questionVersion === nextQuestion.version ? savedAnswers[nextQuestion.id] : undefined
    setIndex(nextIndex); setSelected(answer?.selected); setFeedback(answer)
    setExplain(false); setReporting(false); setReport(''); setMessage(''); setError('')
  }
  async function toggleBookmark() {
    if (!question || !bookmarks || saving) return
    const saved = !bookmarks.has(question.id)
    setSaving(true)
    setBookmarkError('')
    try {
      await api(`/practice/bookmarks/${encodeURIComponent(question.id)}`, { method: 'PUT', body: JSON.stringify({ saved }) }, false, true)
      setBookmarks(current => {
        const next = new Set(current)
        if (saved) next.add(question.id)
        else next.delete(question.id)
        return next
      })
    } catch (error) { setBookmarkError(error instanceof Error ? error.message : 'Unable to update the bookmark.') }
    finally { setSaving(false) }
  }
  return <ScreenLayout>
    <div className="practice-heading"><div><p><Link to={savedOnly ? '/app/saved' : custom ? '/app/practice/new' : '/app/practice'}><Icon icon={ArrowLeft}/> {savedOnly ? 'Saved' : custom ? 'Build a practice set' : 'Practice hub'}</Link></p><h1>{savedOnly ? 'Practise saved questions' : custom ? 'Custom practice' : chapter ?? 'Mixed practice'}</h1></div>{question && <span className="counter">QUESTION {index + 1} OF {questions.length}</span>}</div>
    <ErrorMessage text={bookmarkError}/>
    <div className="progress-track"><div style={{ width: questions.length ? `${(index + 1) / questions.length * 100}%` : '0%' }} /></div>
    <ErrorMessage text={error}/>{error && <button className="outline-button" onClick={load} disabled={loading || busy}>Reload questions</button>}<SnackbarMessage message={message}/>
    {loading ? <LoadingState label="Loading questions..."/> : !question ? !error && <div className="screen-card"><p>{custom ? 'No questions match this practice set.' : savedOnly ? 'You haven’t saved any questions yet.' : questionId ? 'This question is not currently available.' : 'No published questions are available yet.'}</p><Link className="screen-button" to={custom ? '/app/practice/new' : '/app/practice'}>Back to practice</Link></div> : <>
      <section className="screen-card question-card">
        <div className="question-meta"><span className="topic-badge">{question.chapter}</span>
          <button className="outline-button" type="button" disabled={!bookmarks || saving} aria-pressed={bookmarks?.has(question.id) ?? false} onClick={() => void toggleBookmark()}><Icon icon={Bookmark}/>{bookmarks?.has(question.id) ? 'Saved' : 'Save question'}</button>
        </div>
        <p className="question-stem">{question.stem}</p>
        <fieldset disabled={busy || Boolean(feedback)}><legend className="sr-only">Choose one answer</legend>
          {question.options.map((option, i) => <label className={'practice-option' + (selected === i ? ' chosen' : '') + (feedback?.correct === i ? ' correct' : '')} key={i}>
            <input type="radio" name="practice-answer" checked={selected === i} onChange={() => setSelected(i)} />
            <span className="option-letter">{String.fromCharCode(65 + i)}</span><span>{option}</span>
          </label>)}
        </fieldset>
        <button className="screen-button" disabled={selected === undefined || busy || Boolean(feedback)} onClick={submit}>Submit answer</button>
        {feedback && <p role="status" className={feedback.isCorrect ? 'answer-correct' : 'answer-incorrect'}>{feedback.isCorrect ? 'Correct!' : `Incorrect. The correct answer is ${String.fromCharCode(65 + feedback.correct)}.`}</p>}
        {feedback && explain && <div className="explanation"><strong>Explanation</strong><p><RichText text={feedback.explanation}/></p></div>}
        {feedback && <div className="workspace-actions">
          <button className="outline-button" type="button" disabled={busy} onClick={() => { setSelected(undefined); setFeedback(undefined); setExplain(false); setError('') }}>Try this question again</button>
          <Link className="outline-button" to={'/app/tutor?q=' + encodeURIComponent(question.id)}>Ask the tutor</Link>
        </div>}
      </section>
      <div className="practice-actions">
        <button className="outline-button" disabled={!feedback} onClick={() => setExplain(value => !value)}>{explain ? 'Hide explanation' : 'Explain this'}</button>
        <button className="outline-button" onClick={() => { setReporting(value => !value); setMessage('') }}>Report an error</button>
        <button className="screen-button" onClick={next} disabled={busy || questions.length < 2}>Next question <Icon icon={ArrowRight}/></button>
      </div>
      {reporting && <form className="screen-card report-form" onSubmit={sendReport}><label>What should we review?<textarea value={report} onChange={e => setReport(e.target.value)} required maxLength={500} /></label><button className="screen-button" disabled={busy}>Send report</button></form>}
    </>}
  </ScreenLayout>
}
