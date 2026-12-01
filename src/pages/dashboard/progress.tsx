import { ArrowRight, BookOpen, ChartNoAxesCombined, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { percentage, type loadPerformance } from '../../entities/attempt/performance'
import { Icon } from '../../shared/ui/icon'
import './progress.css'

const mockDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

export function DashboardProgress({ stats, showPerformanceLink = true }: { stats: Awaited<ReturnType<typeof loadPerformance>>; showPerformanceLink?: boolean }) {
  const history = stats.completed.slice(0, 5).reverse().map(attempt => ({
    ...attempt,
    percent: percentage(attempt.score ?? 0, attempt.count),
    date: mockDate.format(attempt.submittedAt ?? attempt.createdAt),
  }))
  const latest = history.at(-1)
  const previous = history.at(-2)
  const delta = latest && previous ? latest.percent - previous.percent : undefined
  const chapters = stats.chapters.filter(chapter => chapter.correct < chapter.questions).slice(0, 3)

  return <section className="dashboard-progress" aria-labelledby="dashboard-progress-title">
    <header className="workspace-row">
      <h2 id="dashboard-progress-title">Your progress</h2>
      {showPerformanceLink && <Link className="dashboard-performance-link" to="/app/results">View performance <Icon icon={ArrowRight}/></Link>}
    </header>
    <div className="dashboard-progress-grid">
      <section className="screen-card dashboard-score-card" aria-labelledby="dashboard-scores-title">
        <h3 id="dashboard-scores-title"><Icon icon={ChartNoAxesCombined}/> Mock score trend</h3>
        {latest ? <>
          <div className="dashboard-score-summary">
            <strong>{latest.percent}%</strong>
            <div><span>Latest mock</span>
              {delta !== undefined && <small data-direction={delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'}>
                {delta === 0 ? 'Same as previous mock' : `${delta > 0 ? '+' : '−'}${Math.abs(delta)} percentage points vs previous`}
              </small>}
            </div>
          </div>
          <ol className="dashboard-score-chart" aria-label="Recent mock scores, oldest to newest">
            {history.map(attempt => <li key={attempt.id}>
              <Link to={`/app/attempts/${attempt.id}/review`} aria-label={`Review ${attempt.title ?? 'mock exam'}, ${attempt.date}, ${attempt.percent}%`} title={attempt.title ?? 'Mock exam'}>
                <span className="dashboard-score-track" aria-hidden="true"><span style={{ height: `${attempt.percent}%` }}/></span>
                <strong>{attempt.percent}%</strong><time dateTime={new Date(attempt.submittedAt ?? attempt.createdAt).toISOString()}>{attempt.date}</time>
              </Link>
            </li>)}
          </ol>
        </> : <div className="dashboard-progress-empty"><p>Complete a mock to see your score trend.</p><Link className="outline-button" to="/app/mocks/custom">Build a mock <Icon icon={ArrowRight}/></Link></div>}
      </section>
      <section className="screen-card dashboard-review-card" aria-labelledby="dashboard-review-title">
        <h3 id="dashboard-review-title"><Icon icon={BookOpen}/> Chapters to revisit</h3>
        {chapters.length ? <ul className="dashboard-review-list">{chapters.map(chapter => {
          const accuracy = percentage(chapter.correct, chapter.questions)
          return <li key={chapter.chapter}><Link to={`/practice?chapter=${encodeURIComponent(chapter.chapter)}`}>
            <span><strong>{chapter.chapter}</strong><small>{chapter.correct} of {chapter.questions} correct</small></span>
            <span className="dashboard-review-score">{accuracy}% <Icon icon={ChevronRight}/></span>
          </Link></li>
        })}</ul> : <div className="dashboard-progress-empty">
          <p>{stats.chapters.length ? 'You’ve answered every question correctly in the chapters you’ve tried.' : 'Answer some practice questions to see which chapters need review.'}</p>
          <Link className="outline-button" to="/app/practice">Open practice <Icon icon={ArrowRight}/></Link>
        </div>}
      </section>
    </div>
  </section>
}
