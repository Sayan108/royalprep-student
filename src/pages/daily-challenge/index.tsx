import { ArrowLeft } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'
import { RichText } from '../../shared/ui/rich-text'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'
import { DailyMockCard } from '../../widgets/mock-cards'
import { studyActivityEvent } from '../../entities/student/goal'

type Result = { score: number; total: number }
type Challenge = {
  date: string
  deadline: number
  serverTime: number
  questions: { id: string; stem: string; options: string[]; correct?: number; explanation?: string }[]
  attempt: { answers: Record<string, number>; submittedAt: string | null; result: Result | null }
}
type Leaderboard = { rank: number; score: number; student: string }[]

function DailyMockLeaderboard({ date, score }: { date?: string; score?: number }) {
  const [rows, setRows] = useState<Leaderboard>()
  const [error, setError] = useState('')
  const { hash } = useLocation()
  const section = useRef<HTMLElement>(null)
  useEffect(() => { if (hash === '#leaderboard') section.current?.scrollIntoView() }, [hash])
  useEffect(() => {
    const controller = new AbortController()
    api<Leaderboard>('/public/daily-mock/leaderboard' + (date ? '?date=' + encodeURIComponent(date) : ''), { signal: controller.signal })
      .then(setRows).catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message) })
    return () => controller.abort()
  }, [date, score])
  return <section className="screen-card workspace-section" id="leaderboard" ref={section}>
    <h2>Daily Mock leaderboard</h2>
    <ErrorMessage text={error}/>
    {!rows && !error && <LoadingState label="Loading scores…"/>}
    {rows && (rows.length ? <ol>{rows.map(item => <li key={item.rank}>{item.student} · {item.score} correct</li>)}</ol> : <p>No submissions yet.</p>)}
  </section>
}

export function DailyMock() {
  const [params] = useSearchParams()
  if (params.get('start') === '1') return <DailyChallenge mock/>
  return <ScreenLayout>
    <div className="workspace-heading"><p><Link to="/app/mocks"><Icon icon={ArrowLeft}/> Mock exams</Link></p><h1>Daily Mock</h1></div>
    <DailyMockCard/>
    <DailyMockLeaderboard/>
  </ScreenLayout>
}

export function DailyChallenge({ mock = false }: { mock?: boolean }) {
  const [challenge, setChallenge] = useState<Challenge>()
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [result, setResult] = useState<Result>()
  const [replaying, setReplaying] = useState(false)
  const [reviewAnswers, setReviewAnswers] = useState<Record<string, number>>({})
  const [localDeadline, setLocalDeadline] = useState(0)
  const [clock, setClock] = useState(Date.now())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(Promise.resolve())
  const path = mock ? '/student/daily-mock' : '/student/daily-quiz'
  const draftKey = `rp-daily-${mock ? 'mock' : 'quiz'}:${sessionStorage.getItem('rp-student-email') ?? ''}`
  const secondsLeft = Math.max(0, Math.ceil((localDeadline - clock) / 1000))
  const dateQuery = mock && challenge ? '?date=' + encodeURIComponent(challenge.date) : ''

  useEffect(() => {
    const controller = new AbortController()
    api<Challenge>(path, { signal: controller.signal }, false, true).then(value => {
      setChallenge(value)
      let saved = value.attempt.answers
      if (!value.attempt.result) {
        try {
          const draft = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null') as { date: string; answers: Record<string, number> } | null
          if (draft?.date === value.date && draft.answers) {
            saved = Object.fromEntries(value.questions.flatMap(question => {
              const choice = draft.answers[question.id]
              return Number.isInteger(choice) && choice >= 0 && choice < question.options.length ? [[question.id, choice]] : []
            }))
          }
        } catch { /* A missing or invalid browser draft does not prevent starting the challenge. */ }
      }
      setAnswers(saved)
      setResult(value.attempt.result ?? undefined)
      const received = Date.now()
      setLocalDeadline(received + value.deadline - value.serverTime)
      setClock(received)
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [path, draftKey])

  useEffect(() => {
    if (!challenge || result) return
    const timer = window.setInterval(() => setClock(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [challenge, result])
  useEffect(() => {
    if (!challenge || result || !localDeadline || secondsLeft > 0) return
    const controller = new AbortController()
    api<Challenge>(path + dateQuery, { signal: controller.signal }, false, true).then(value => {
      setChallenge(value)
      setAnswers(value.attempt.answers)
      setResult(value.attempt.result ?? undefined)
      window.dispatchEvent(new Event(studyActivityEvent))
    }).catch((error: Error) => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [challenge, dateQuery, localDeadline, path, result, secondsLeft])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true); setError('')
    try {
      await pending.current
      setResult(await api<Result>(path + '/submit' + dateQuery, { method: 'POST', body: JSON.stringify({ answers }) }, false, true))
      setChallenge(await api<Challenge>(path + dateQuery, {}, false, true))
      window.dispatchEvent(new Event(studyActivityEvent))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to submit your answers.')
    } finally {
      setBusy(false)
    }
  }

  function choose(id: string, choice: number) {
    const next = { ...answers, [id]: choice }
    setAnswers(next)
    if (!challenge) return
    try { sessionStorage.setItem(draftKey, JSON.stringify({ date: challenge.date, answers: next })) }
    catch { /* The in-memory answers remain available if browser storage is full. */ }
    pending.current = pending.current.then(async () => {
      try { await api(path + '/answers' + dateQuery, { method: 'PUT', body: JSON.stringify({ answers: next }) }, false, true) }
      catch (error) { if (error instanceof Error) setError(error.message) }
    })
  }

  return <ScreenLayout>
    <div className="workspace-heading">
      <p><Link to={mock ? '/app/mocks' : '/app/practice'}><Icon icon={ArrowLeft}/> {mock ? 'Mock exams' : 'Practice'}</Link></p>
      <h1>{mock ? 'Daily Mock' : 'Daily quiz'}</h1>
      <p>{mock ? 'Take today’s timed challenge and compare your score.' : 'Build a daily habit with a focused question set.'}</p>
    </div>
    <ErrorMessage text={error}/>
    {!challenge && !error && <LoadingState label="Loading challenge…"/>}
    {challenge && <>
      <div className="workspace-banner">
        {result ? <strong role="status">Your score is {result.score}/{result.total}</strong> : secondsLeft === 0 ?
          <strong role="status">Time is up for today’s challenge.</strong> :
          <strong role="timer">Time remaining · {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</strong>}
        <span>{challenge.questions.length} questions</span>
        {mock && result && <button className="outline-button" type="button" aria-pressed={replaying} onClick={() => { setReplaying(value => !value); setReviewAnswers({}) }}>{replaying ? 'View scored attempt' : 'Try untimed review'}</button>}
      </div>
      <form className="daily-questions workspace-section" onSubmit={submit}>
        {challenge.questions.map((question, index) => <fieldset className="screen-card" disabled={!replaying && (busy || secondsLeft === 0 || Boolean(result))} key={question.id}>
          <legend>{index + 1}. {question.stem}</legend>
          {question.options.map((option, choice) => <label key={choice} className={'practice-option' + ((replaying ? reviewAnswers : answers)[question.id] === choice ? ' chosen' : '') + (question.correct === choice && (!replaying || reviewAnswers[question.id] !== undefined) ? ' correct' : '')}>
            <input type="radio" name={question.id} checked={(replaying ? reviewAnswers : answers)[question.id] === choice} onChange={() => replaying ? setReviewAnswers(current => ({ ...current, [question.id]: choice })) : choose(question.id, choice)}/>
            <span className="option-letter">{String.fromCharCode(65 + choice)}</span><span>{option}</span>
          </label>)}
          {result && question.explanation && (!replaying || reviewAnswers[question.id] !== undefined) && <p className="explanation"><RichText text={question.explanation}/></p>}
        </fieldset>)}
        {!result && <button className="gold-button" disabled={busy || secondsLeft === 0 || Object.keys(answers).length !== challenge.questions.length}>{busy ? 'Submitting…' : 'Submit challenge'}</button>}
      </form>
      {mock && <DailyMockLeaderboard date={challenge.date} score={result?.score}/>}
    </>}
  </ScreenLayout>
}
