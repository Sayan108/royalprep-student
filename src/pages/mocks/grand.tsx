import { ArrowLeft } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'

export type GrandSchedule = { date: string; opensAt: number; closesAt: number; nextOpensAt: number; serverTime: number; count: number; minutes: number; attemptId: string | null }
type Standing = { rank: number; student: string; score: number; seconds: number; isMe: boolean; country: string | null }
type Leaderboard = { candidates: number; rows: Standing[]; me: Standing | null; percentile: number | null }
const format = (time: number) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(time)

export function GrandMock() {
  const [event, setEvent] = useState<GrandSchedule>()
  const [board, setBoard] = useState<Leaderboard>()
  const [clock, setClock] = useState(Date.now())
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const refresh = useCallback(async (signal?: AbortSignal) => {
    const [schedule, ranking] = await Promise.all([
      api<GrandSchedule>('/student/grand-mock', { signal }, false, true),
      api<Leaderboard>('/student/grand-mock/leaderboard', { signal }, false, true),
    ])
    setEvent(schedule); setBoard(ranking); setClock(schedule.serverTime)
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const load = () => refresh(controller.signal).catch((error: Error) => { if (!controller.signal.aborted) setError(error.message) })
    void load()
    const interval = window.setInterval(load, 60_000)
    return () => { controller.abort(); window.clearInterval(interval) }
  }, [refresh])
  const open = event && clock < event.closesAt && clock >= event.opensAt
  async function start() {
    setBusy(true); setError('')
    try {
      const attempt = await api<{ id: string }>('/student/grand-mock/start', { method: 'POST' }, false, true)
      navigate('/app/attempts/' + attempt.id)
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to start the Grand Mock.') }
    finally { setBusy(false) }
  }
  return <ScreenLayout>
    <div className="workspace-heading"><p><Link to="/app/mocks"><Icon icon={ArrowLeft}/> Mock exams</Link></p><h1>Global MRCS Grand Mock</h1><p>A free, ranked Paper 1 mock every Sunday.</p></div>
    <ErrorMessage text={error}/>
    {!event && !error && <LoadingState label="Loading Grand Mock…"/>}
    {event && <div className="screen-card tile-practice">
      <h2>{open ? 'This week’s mock is open' : 'Next Grand Mock'}</h2>
      <p>{open ? `Closes ${format(event.closesAt)}` : `Opens ${format(event.nextOpensAt)}`} · {event.count} questions · {event.minutes} minutes</p>
      {event.attemptId ? <Link className="gold-button" to={'/app/attempts/' + event.attemptId}>Open my attempt</Link> :
        open && <button className="gold-button" type="button" disabled={busy} onClick={() => void start()}>{busy ? 'Opening…' : 'Start ranked mock'}</button>}
    </div>}
    {board && <section className="screen-card workspace-section">
      <div className="workspace-row"><h2>Grand Mock leaderboard</h2><button className="outline-button" onClick={() => void refresh().catch((error: Error) => setError(error.message))}>Refresh</button></div>
      <p>{board.candidates} results{board.me && ` · Your rank ${board.me.rank} · Percentile ${board.percentile}`}</p>
      {board.rows.length ? <div className="workspace-table"><table className="workspace-course-list">
        <thead><tr><th>Rank</th><th>Candidate</th><th>Score</th></tr></thead>
        <tbody>{board.rows.map((row, index) => <tr key={index}><td>{row.rank}</td><td>{row.student}{row.isMe ? ' (you)' : ''}{row.country && ` · ${row.country}`}</td><td>{row.score}/{event?.count ?? 180}</td></tr>)}</tbody>
      </table></div> : <p>Scores appear after candidates submit.</p>}
    </section>}
  </ScreenLayout>
}
