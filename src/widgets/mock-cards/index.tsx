import { CalendarDays, Puzzle, Timer, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../../shared/api'
import { Icon } from '../../shared/ui/icon'
import { LoadingState } from '../../shared/ui/loading-state'
import '../../shared/styles/mocks.css'

export type DailyOverview = {
  date: string
  opensAt: number
  closesAt: number
  serverTime: number
  chapters: string[]
  count: number
  minutes: number
  status: 'ready' | 'active' | 'completed'
  score: number | null
  percentile: number | null
}

const countdown = (milliseconds: number) => {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000))
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':')
}

export function DailyMockCard() {
  const [data, setData] = useState<DailyOverview>()
  const [availability, setAvailability] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading')
  const [clock, setClock] = useState(Date.now())
  const [offset, setOffset] = useState(0)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const load = () => api<DailyOverview>('/student/daily-mock/overview', { signal: controller.signal }, false, true)
      .then(value => { setData(value); setOffset(value.serverTime - Date.now()); setAvailability('ready') })
      .catch(error => { if (!controller.signal.aborted) setAvailability(error instanceof ApiError && error.status === 404 ? 'unavailable' : 'error') })
    void load()
    const refresh = window.setInterval(load, 30_000)
    const timer = window.setInterval(() => setClock(Date.now()), 1000)
    return () => { controller.abort(); window.clearInterval(refresh); window.clearInterval(timer) }
  }, [retry])
  const remaining = data ? data.closesAt - clock - offset : 0
  const open = availability === 'ready' && remaining > 0

  return <section className="screen-card daily-mock-card">
    <div className="workspace-row">
      <span className="mock-live">{data?.status === 'completed' && open ? 'Completed' : open ? 'Live now' : 'Daily Mock'}</span>
      {open && <span className="mock-countdown"><Icon icon={Timer}/> Closes in {countdown(remaining)}</span>}
    </div>
    <h2><Icon icon={CalendarDays}/> Today’s Daily Mock</h2>
    {availability === 'loading' && <LoadingState label="Loading today’s mock…" compact/>}
    {(availability === 'unavailable' || (availability === 'ready' && !open)) && <p>Check back for the next Daily Mock at 11:30 AM IST.</p>}
    {availability === 'error' && <div><p>Couldn’t load today’s mock.</p><button type="button" className="outline-button" onClick={() => { setAvailability('loading'); setRetry(value => value + 1) }}>Try again</button></div>}
    {open && data && <>
      <p className="daily-mock-chapters">{data.chapters.join(' + ')}</p>
      <p>{data.count} questions · {data.minutes} minutes · New mock at 11:30 AM IST</p>
      {data.score !== null ? <p>Score <strong>{data.score}/{data.count}</strong>{data.percentile != null && ' · Percentile ' + data.percentile}</p> : <p>One scored attempt, followed by untimed review.</p>}
      <div className="workspace-actions">
        <Link className="gold-button" to="/app/daily-mock?start=1">{data.status === 'completed' ? 'Open untimed review' : data.status === 'active' ? 'Resume scored attempt' : 'Start scored attempt'}</Link>
        <Link className="outline-button" to="/app/daily-mock#leaderboard">Leaderboard</Link>
      </div>
    </>}
  </section>
}

export function CustomMockCard() {
  return <section className="screen-card custom-mock-card tile-plan">
    <span className="mock-card-icon"><Icon icon={Puzzle} size={24}/></span>
    <h2>Create Custom Mock</h2>
    <p>Pick chapters, question type and count. Choose Tutor or Exam mode.</p>
    <Link className="gold-button" to="/app/mocks/custom">Build a mock</Link>
  </section>
}

export function GrandMockCard() {
  return <section className="screen-card tile-retain">
    <h2><Icon icon={Trophy}/> Free Grand Mock</h2><p>Sit a full, ranked Paper 1 mock every Sunday.</p>
    <Link className="outline-button" to="/app/mocks/grand">Open Grand Mock</Link>
  </section>
}
