import { ArrowRight, CalendarDays, Laptop, LockKeyhole, Timer } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { Attempt, AttemptSummary } from '../../entities/attempt'
import { api } from '../../shared/api'
import { randomId } from '../../shared/id'
import { ErrorMessage } from '../../shared/ui/error-message'
import { Icon } from '../../shared/ui/icon'
import { LoadingState } from '../../shared/ui/loading-state'
import { CustomMockCard, DailyMockCard, GrandMockCard } from '../../widgets/mock-cards'
import { ScreenLayout } from '../../widgets/screen-layout'

type Mock = { id: string; title: string; count: number; available: number; free: boolean; ranked?: boolean }
type Catalog = { limited: boolean; mocks: Mock[] }
type Standing = { rank: number; student: string; score: number; isMe: boolean }

function RankedBoard({ mock }: { mock: Mock }) {
  const [rows, setRows] = useState<Standing[]>()
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api<Standing[]>('/student/mock-catalog/' + encodeURIComponent(mock.id) + '/leaderboard', { signal: controller.signal }, false, true)
      .then(setRows).catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message) })
    return () => controller.abort()
  }, [mock.id])
  return <section className="screen-card workspace-section">
    <div className="workspace-row"><h2>{mock.title} leaderboard</h2><Link to="/app/mocks">Close leaderboard</Link></div>
    <ErrorMessage text={error}/>
    {!rows && !error && <LoadingState label="Loading scores…"/>}
    {rows && (rows.length ? <ol>{rows.map(row => <li key={row.rank}>{row.student}{row.isMe ? ' (you)' : ''} · {row.score}/{mock.count}</li>)}</ol> : <p>No scored attempts yet.</p>)}
  </section>
}

export function Mocks() {
  const [attempts, setAttempts] = useState<AttemptSummary[]>()
  const [catalog, setCatalog] = useState<Catalog>()
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [retry, setRetry] = useState(0)
  const [starting, setStarting] = useState<string>()
  const requestIds = useRef(new Map<string, string>())
  const [params] = useSearchParams()
  const navigate = useNavigate()
  useEffect(() => {
    const controller = new AbortController()
    const fail = (failure: Error) => { if (!controller.signal.aborted) setLoadError(failure.message) }
    api<AttemptSummary[]>('/student/attempts', { signal: controller.signal }, false, true).then(setAttempts).catch(fail)
    api<Catalog>('/student/mock-catalog', { signal: controller.signal }, false, true).then(setCatalog).catch(fail)
    return () => controller.abort()
  }, [retry])
  const ranked = catalog?.mocks.find(mock => mock.ranked && mock.id === params.get('leaderboard'))
  async function start(mock: Mock) {
    setStarting(mock.id); setError('')
    const requestId = requestIds.current.get(mock.id) ?? randomId()
    requestIds.current.set(mock.id, requestId)
    try {
      const attempt = await api<Attempt>('/student/attempts', {
        method: 'POST', body: JSON.stringify({ requestId, preset: mock.id }),
      }, false, true)
      navigate('/app/mocks/' + attempt.id)
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Unable to start the mock.') }
    finally { setStarting(undefined) }
  }

  return <ScreenLayout>
    <div className="workspace-heading"><h1><Icon icon={CalendarDays}/> Mocks</h1><p>A fresh Daily Mock every day, plus mocks you build yourself.</p></div>
    <div className="mock-cards-row"><DailyMockCard/><CustomMockCard/></div>
    <section className="workspace-section">
      <h2><Icon icon={Timer}/> Full mocks on the exam screen</h2>
      <div className="workspace-banner"><p><Icon icon={Laptop}/> For the full exam experience, sit mocks on a computer. Use strike-through, flags and the question navigator. The timer keeps running if you close the tab.</p></div>
      <ErrorMessage text={loadError || error}/>
      {loadError && <button className="outline-button" type="button" onClick={() => { setLoadError(''); setRetry(value => value + 1) }}>Try again</button>}
      {!catalog && !loadError && <LoadingState label="Loading mocks…"/>}
      {catalog && <div className="workspace-grid workspace-grid-three mock-lobby-papers">{catalog.mocks.map(mock => {
        const locked = catalog.limited && !mock.free
        return <article className="screen-card" key={mock.id}>
          <h3>{mock.title}</h3><p>{mock.count} questions · {mock.count} minutes{mock.ranked && ' · Ranked'}</p>
          <div className="workspace-actions">
            {locked ? <Link className="outline-button" to="/app/billing"><Icon icon={LockKeyhole}/> Upgrade to unlock</Link> :
              <button type="button" className="screen-button" disabled={Boolean(starting) || mock.available < mock.count} onClick={() => void start(mock)}>
                {starting === mock.id ? 'Preparing…' : mock.available < mock.count ? 'Awaiting question bank' : 'Start mock'}
              </button>}
            {mock.ranked && !locked && <Link className="outline-button" to={'?leaderboard=' + encodeURIComponent(mock.id)}>Leaderboard</Link>}
          </div>
        </article>
      })}</div>}
    </section>
    {ranked && <RankedBoard key={ranked.id} mock={ranked}/>}
    <div className="workspace-section"><GrandMockCard/></div>
    <section className="workspace-section">
      <div className="workspace-row"><h2>Mock history</h2><Link to="/app/results">My performance <Icon icon={ArrowRight}/></Link></div>
      {!attempts && !loadError && <LoadingState label="Loading attempts…"/>}
      {attempts?.length ? <ul className="workspace-list">{attempts.map(attempt => <li className="screen-card workspace-row" key={attempt.id}>
        <div><strong>{attempt.title ?? (attempt.status === 'active' ? 'Mock in progress' : 'Submitted mock')}</strong><p>{new Date(attempt.createdAt).toLocaleString()} · {attempt.count} questions{attempt.score !== null && (' · ' + attempt.score + '/' + attempt.count + ' correct')}</p></div>
        <Link className="outline-button" to={attempt.status === 'active' && attempt.mode === 'tutor' ? '/app/practice/' + attempt.id : '/app/attempts/' + attempt.id + (attempt.status === 'submitted' ? '/review' : '')}>{attempt.status === 'active' ? 'Resume' : 'Review result'}</Link>
      </li>)}</ul> : attempts && <p>Your mock attempts will appear here.</p>}
    </section>
  </ScreenLayout>
}
