import { Activity, ArrowRight, BookOpen, ClipboardList, Search, Target, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadPerformance, percentage } from '../../entities/attempt/performance'
import { ErrorMessage } from '../../shared/ui/error-message'
import { Icon } from '../../shared/ui/icon'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'
import { DashboardProgress } from '../dashboard/progress'
import './performance.css'

const resultDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' })

export function Performance() {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof loadPerformance>>>()
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [query, setQuery] = useState('')
  const [order, setOrder] = useState('lowest')

  useEffect(() => {
    const controller = new AbortController()
    loadPerformance(controller.signal).then(setStats).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [retry])

  const chapters = stats?.chapters.filter(chapter => chapter.chapter.toLowerCase().includes(query.trim().toLowerCase())) ?? []
  if (order === 'highest') chapters.reverse()
  if (order === 'most') chapters.sort((a, b) => b.questions - a.questions)

  return <ScreenLayout>
    <div className="performance-page">
      <header className="performance-heading workspace-row">
        <div><h1>My performance</h1><p>Track mock scores and see how you’re doing by chapter.</p></div>
        <Link className="gold-button" to="/app/mocks/custom">Create custom mock <Icon icon={ArrowRight}/></Link>
      </header>
      <ErrorMessage text={error}/>
      {error && <button className="outline-button" type="button" onClick={() => { setError(''); setRetry(value => value + 1) }}>Try again</button>}
      {!stats && !error && <LoadingState label="Loading performance…"/>}
      {stats && <>
        <section className="performance-metrics" aria-label="Performance summary">
          {[
            { label: 'Questions studied', value: stats.questions.toLocaleString(), icon: ClipboardList, tone: 'practice' },
            { label: 'Overall accuracy', value: stats.questions ? `${stats.accuracy}%` : '—', icon: Target, tone: 'retain' },
            { label: 'Mocks completed', value: stats.completed.length, icon: Trophy, tone: 'learn' },
          ].map(metric => <div className={`screen-card tile-${metric.tone}`} key={metric.label}>
            <Icon icon={metric.icon} size={22}/><div><span>{metric.label}</span><strong>{metric.value}</strong></div>
          </div>)}
        </section>
        <DashboardProgress stats={stats} showPerformanceLink={false}/>
        <section className="screen-card performance-detail" aria-labelledby="performance-chapters">
          <div className="workspace-row performance-detail-heading">
            <h2 id="performance-chapters"><Icon icon={BookOpen}/> Accuracy by chapter</h2>
            {stats.chapters.length > 0 && <div className="performance-controls">
              <label><Icon icon={Search}/><input type="search" aria-label="Find a chapter" placeholder="Find a chapter" value={query} onChange={event => setQuery(event.target.value)}/></label>
              <select aria-label="Sort chapters" value={order} onChange={event => setOrder(event.target.value)}>
                <option value="lowest">Lowest accuracy</option><option value="highest">Highest accuracy</option><option value="most">Most answered</option>
              </select>
            </div>}
          </div>
          {chapters.length ? <ul className="performance-chapter-list">{chapters.map(chapter => {
            const score = percentage(chapter.correct, chapter.questions)
            return <li key={chapter.chapter}>
              <div><strong>{chapter.chapter}</strong><small>{chapter.correct} of {chapter.questions} correct</small></div>
              <div className="performance-accuracy"><meter min={0} max={100} value={score} aria-label={`${chapter.chapter} accuracy`}/><strong>{score}%</strong></div>
              <Link to={`/practice?chapter=${encodeURIComponent(chapter.chapter)}`} aria-label={`Practise ${chapter.chapter}`}>Practise <Icon icon={ArrowRight}/></Link>
            </li>
          })}</ul> : <p>{stats.chapters.length ? 'No chapters match your search.' : 'Answer practice questions to see your chapter accuracy.'}</p>}
        </section>
        <section className="screen-card performance-detail" aria-labelledby="performance-history">
          <div className="workspace-row performance-detail-heading">
            <h2 id="performance-history"><Icon icon={Activity}/> Mock history</h2>
            {!!stats.completed.length && <span>{stats.completed.length} completed</span>}
          </div>
          {stats.completed.length ? <ul className="performance-history-list">{stats.completed.map(attempt => <li key={attempt.id}>
            <span className="performance-result-score">{percentage(attempt.score ?? 0, attempt.count)}%</span>
            <div><strong>{attempt.title ?? 'Mock exam'}</strong><small>{attempt.score ?? 0}/{attempt.count} correct · {resultDate.format(attempt.submittedAt ?? attempt.createdAt)}</small></div>
            <Link to={`/app/attempts/${attempt.id}/review`} aria-label={`Review ${attempt.title ?? 'mock exam'}`}>Review <Icon icon={ArrowRight}/></Link>
          </li>)}</ul> : <p>Finish a mock to see your results here.</p>}
        </section>
      </>}
    </div>
  </ScreenLayout>
}
