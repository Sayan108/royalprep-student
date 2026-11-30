import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { PracticeQuestion } from '../../entities/question'
import { LearningResourceList } from '../../features/learning-resource-list'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'

export function Saved() {
  const [questions, setQuestions] = useState<PracticeQuestion[]>()
  const [error, setError] = useState('')
  const [removing, setRemoving] = useState<string>()
  useEffect(() => {
    const controller = new AbortController()
    api<PracticeQuestion[]>('/practice/bookmarks', { signal: controller.signal }, false, true).then(setQuestions).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [])

  async function remove(id: string) {
    setRemoving(id); setError('')
    try {
      await api(`/practice/bookmarks/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify({ saved: false }) }, false, true)
      setQuestions(current => current?.filter(question => question.id !== id))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to remove the question.')
    } finally {
      setRemoving(undefined)
    }
  }

  return <ScreenLayout>
    <div className="workspace-heading"><h1>Saved</h1><p>Revisit the questions and learning resources you bookmarked.</p></div>
    <section className="workspace-section">
      <div className="workspace-row"><h2>Saved questions</h2>{Boolean(questions?.length) && <Link className="gold-button" to="/practice?saved=1">Practise saved questions</Link>}</div>
      <ErrorMessage text={error}/>
      {!questions && !error && <LoadingState label="Loading saved questions…"/>}
      {questions?.length ? <ul className="workspace-list">{questions.map(question => <li className="screen-card workspace-row" key={question.id}>
        <div><span className="topic-badge">{question.chapter}</span><p>{question.stem}</p></div>
        <div className="workspace-actions">
          <Link className="screen-button" to={`/practice?saved=1&question=${encodeURIComponent(question.id)}`}>Open question</Link>
          <button className="outline-button" type="button" disabled={Boolean(removing)} onClick={() => void remove(question.id)}>Remove</button>
        </div>
      </li>)}</ul> : questions && <p>Use “Save question” during <Link to="/app/practice">practice</Link> to keep it here.</p>}
    </section>
    <section className="workspace-section"><h2>Saved learning resources</h2><LearningResourceList savedOnly/></section>
  </ScreenLayout>
}
