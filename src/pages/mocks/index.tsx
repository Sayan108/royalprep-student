import { ArrowRight, Puzzle, Timer, Trophy } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LoadingState } from '../../shared/ui/loading-state'
import { ErrorMessage } from '../../shared/ui/error-message'
import { ScreenLayout } from '../../widgets/screen-layout'
import type { AttemptSummary } from '../../entities/attempt'
import { api } from '../../shared/api'
import type { Attempt } from '../../entities/attempt'
import { randomId } from '../../shared/id'
import { useNavigate } from 'react-router-dom'

export function Mocks() {
  const [attempts, setAttempts] = useState<AttemptSummary[]>()
  const [error, setError] = useState('')
  const [request, setRequest] = useState(0)
  const [chapters, setChapters] = useState<{ practiceChapter: string; paper?: number; mcqCount?: number }[]>()
  const [starting, setStarting] = useState<number>()
  const navigate = useNavigate()
  useEffect(() => {
    const controller = new AbortController()
    api<AttemptSummary[]>('/student/attempts', { signal: controller.signal }, false, true).then(setAttempts).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    api<NonNullable<typeof chapters>>('/public/course-catalog', { signal: controller.signal }).then(setChapters).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [request])
  const papers = [
    { id: 0, label: 'Mini mock', count: 20 }, { id: 1, label: 'Paper 1 full mock', count: 180 }, { id: 2, label: 'Paper 2 full mock', count: 120 },
  ].map(paper => {
    const matching = (chapters ?? []).filter(chapter => !paper.id || chapter.paper === paper.id)
    return { ...paper, names: Array.from(new Set(matching.map(item => item.practiceChapter).filter(Boolean))), available: matching.reduce((sum, item) => sum + (item.mcqCount ?? 0), 0) }
  })
  async function start(paper: typeof papers[number]) {
    setStarting(paper.id); setError('')
    try {
      const attempt = await api<Attempt>('/student/attempts', { method: 'POST', body: JSON.stringify({ requestId: randomId(), chapters: paper.names, count: paper.count, durationMinutes: paper.count }) }, false, true)
      navigate('/app/attempts/' + attempt.id)
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to start the mock.') }
    finally { setStarting(undefined) }
  }

  return <ScreenLayout>
    <div className="workspace-heading"><h1>Mock exams</h1><p>Take the Daily Mock or build a timed practice exam from your chosen chapters.</p></div>
    <div className="workspace-grid workspace-grid-two">
      <section className="screen-card tile-practice"><h2><Icon icon={Timer}/> Daily Mock</h2><p>Complete today’s timed set and view the leaderboard.</p><Link className="gold-button" to="/app/daily-mock">Open Daily Mock</Link></section>
      <section className="screen-card tile-plan"><h2><Icon icon={Puzzle}/> Custom mock</h2><p>Choose the chapters, question count and duration.</p><Link className="screen-button" to="/app/mocks/new">Create custom mock</Link></section>
      <section className="screen-card tile-retain"><h2><Icon icon={Trophy}/> Grand Mock</h2><p>Sit Sunday’s full Paper 1 and see your rank.</p><Link className="gold-button" to="/app/mocks/grand">Open Grand Mock</Link></section>
    </div>
    <section className="workspace-section">
      <div className="workspace-row"><h2>Mock history</h2><Link to="/app/results">My performance <Icon icon={ArrowRight}/></Link></div>
      <ErrorMessage text={error}/>
      {error && <button className="outline-button" type="button" onClick={() => { setError(''); setRequest(value => value + 1) }}>Try again</button>}
      {!attempts && !error && <LoadingState label="Loading attempts…"/>}
      {attempts?.length ? <ul className="workspace-list">{attempts.map(attempt => <li className="screen-card workspace-row" key={attempt.id}>
        <div><strong>{attempt.status === 'active' ? 'In progress' : 'Submitted'}</strong><p>{new Date(attempt.createdAt).toLocaleString()} · {attempt.count} questions{attempt.score !== null && ` · ${attempt.score}/${attempt.count} correct`}</p></div>
        <Link className="outline-button" to={`/app/attempts/${attempt.id}${attempt.status === 'active' ? '' : '/review'}`}>{attempt.status === 'active' ? 'Resume' : 'Review result'}</Link>
      </li>)}</ul> : attempts && <p>Your custom mocks will appear here.</p>}
    </section>
    <section className="workspace-section">
      <h2>Timed practice papers</h2>
      <div className="workspace-grid workspace-grid-three">{papers.map(paper => <article className="screen-card" key={paper.id}>
        <h3>{paper.label}</h3><p>{paper.count} questions · {paper.count} minutes</p>
        <button type="button" className="outline-button" disabled={starting !== undefined || paper.available < paper.count} onClick={() => void start(paper)}>{starting === paper.id ? 'Preparing…' : paper.available < paper.count ? 'Awaiting question bank' : 'Start mock'}</button>
      </article>)}</div>
    </section>
  </ScreenLayout>
}
