import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadPerformance, percentage } from '../../entities/attempt/performance'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'

export function Performance() {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof loadPerformance>>>()
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    loadPerformance(controller.signal).then(setStats).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [])
  return <ScreenLayout>
    <div className="workspace-heading"><h1>My performance</h1><p>Review your latest practice answers and submitted custom mocks.</p></div>
    <ErrorMessage text={error}/>
    {!stats && !error && <LoadingState label="Loading performance…"/>}
    {stats && <>
      <section className="workspace-grid workspace-grid-three" aria-label="Performance summary">
        <div className="screen-card workspace-metric tile-practice"><p>Questions studied</p><strong className="workspace-value">{stats.questions.toLocaleString()}</strong></div>
        <div className="screen-card workspace-metric tile-retain"><p>Overall accuracy</p><strong className="workspace-value">{stats.accuracy}%</strong></div>
        <div className="screen-card workspace-metric tile-learn"><p>Custom mocks completed</p><strong className="workspace-value">{stats.completed.length}</strong></div>
      </section>
      <section className="screen-card workspace-section">
        <h2>Accuracy by chapter</h2>
        {stats.chapters.length ? <ul className="workspace-chart">{stats.chapters.map(chapter => {
          const score = percentage(chapter.correct, chapter.questions)
          return <li key={chapter.chapter}>
            <div className="workspace-row"><span>{chapter.chapter} · {chapter.correct}/{chapter.questions}</span><strong>{score}%</strong></div>
            <progress className="workspace-progress" max={100} value={score} aria-label={`${chapter.chapter} accuracy`}/>
          </li>
        })}</ul> : <p>Answer a practice question to see your chapter accuracy.</p>}
      </section>
      <section className="workspace-section">
        <div className="workspace-row"><h2>Mock score history</h2><Link className="outline-button" to="/app/mocks/new">Create custom mock</Link></div>
        {stats.completed.length ? <ul className="workspace-list">{stats.completed.map(attempt => <li className="screen-card workspace-row" key={attempt.id}>
          <div><strong>{percentage(attempt.score ?? 0, attempt.count)}%</strong><p>{attempt.score}/{attempt.count} correct{attempt.submittedAt && ` · ${new Date(attempt.submittedAt).toLocaleDateString()}`}</p></div>
          <Link className="outline-button" to={`/app/attempts/${attempt.id}/review`}>Review result</Link>
        </li>)}</ul> : <p>Finish a custom mock to see your results here.</p>}
      </section>
    </>}
  </ScreenLayout>
}
