import { ArrowRight, Brain, SlidersHorizontal, Target, Timer } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'
import { ChapterGroups } from '../../entities/chapter/groups'
import type { PracticeChapter } from '../../entities/chapter/syllabus'

type Chapter = PracticeChapter

export function PracticeHub() {
  const [chapters, setChapters] = useState<Chapter[]>()
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api<Chapter[]>('/public/chapters', { signal: controller.signal }).then(setChapters).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [])
  const count = chapters?.reduce((sum, chapter) => sum + chapter.questionCount, 0)
  const filtered = chapters?.filter(chapter => `${chapter.name} ${chapter.code ?? ''} ${chapter.groupLabel ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()))

  return <ScreenLayout>
    <div className="workspace-heading"><h1>Practice</h1><p>{count === undefined ? 'Choose how you want to practise.' : `${count.toLocaleString()} published single-best-answer questions.`}</p></div>
    <div className="workspace-grid">
      <Link className="screen-card workspace-tile tile-practice" to="/app/practice/new"><strong><Icon icon={SlidersHorizontal}/> Custom practice</strong><p>Choose your chapters, question count and filters</p></Link>
      <Link className="screen-card workspace-tile tile-learn" to="/app/daily-quiz"><strong><Icon icon={Target}/> Daily quiz</strong><p>Take today’s quiz</p></Link>
      <Link className="screen-card workspace-tile tile-plan" to="/app/mocks"><strong><Icon icon={Timer}/> Mock exams</strong><p>Build a timed mock or take the Daily Mock</p></Link>
      <Link className="screen-card workspace-tile tile-retain" to="/app/mistakes"><strong><Icon icon={Brain}/> My Mistakes</strong><p>Revisit questions you missed</p></Link>
    </div>
    <p><Link className="outline-button" to="/practice">Start mixed practice <Icon icon={ArrowRight}/></Link></p>
    <section className="workspace-section">
      <h2>Quick start by chapter</h2>
      <label className="library-search">Find a chapter<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by chapter"/></label>
      <ErrorMessage text={error}/>
      {!chapters && !error && <LoadingState label="Loading chapters…"/>}
      {filtered && (filtered.length ? <ChapterGroups chapters={filtered}>{group => <div className="workspace-table"><table className="workspace-course-list">
        <thead><tr><th scope="col">Chapter</th><th scope="col">Questions</th><th scope="col"><span className="sr-only">Practice links</span></th></tr></thead>
        <tbody>{group.map(chapter => <tr key={chapter.name}><td>{chapter.name}</td><td>{chapter.questionCount}</td><td><Link className="screen-button" aria-label={`Practise ${chapter.name}`} to={`/practice?chapter=${encodeURIComponent(chapter.name)}`}>Start</Link></td></tr>)}</tbody>
      </table></div>}</ChapterGroups> : <p>{search ? 'No chapters match your search.' : 'No chapters are available yet.'}</p>)}
    </section>
  </ScreenLayout>
}
