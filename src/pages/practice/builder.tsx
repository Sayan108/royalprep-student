import { ArrowLeft } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'
import { ChapterGroups } from '../../entities/chapter/groups'
import type { PracticeChapter } from '../../entities/chapter/syllabus'
import '../../shared/styles/mocks.css'

type Chapter = PracticeChapter

export function PracticeBuilder() {
  const [params] = useSearchParams()
  const initialChapter = params.get('chapter')
  const [chapters, setChapters] = useState<Chapter[]>()
  const [selected, setSelected] = useState<string[]>(() => initialChapter ? [initialChapter] : [])
  const [count, setCount] = useState(20)
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  useEffect(() => {
    const controller = new AbortController()
    api<Chapter[]>('/public/chapters', { signal: controller.signal }).then(items => {
      setChapters(items)
      setSelected(current => current.filter(name => items.some(item => item.name === name)))
    }).catch((error: Error) => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [])

  function start(event: React.FormEvent) {
    event.preventDefault()
    const query = new URLSearchParams({ count: String(count), filter })
    for (const chapter of selected) query.append('include', chapter)
    navigate('/practice?' + query)
  }

  return <ScreenLayout>
    <div className="workspace-heading">
      <p><Link to="/app/practice"><Icon icon={ArrowLeft}/> Practice</Link></p>
      <h1>Build a practice set</h1>
      <p>Get feedback as you go. For a timed test, <Link to="/app/mocks/new">create a custom mock</Link>.</p>
    </div>
    <ErrorMessage text={error}/>
    {!chapters && !error && <LoadingState label="Loading chapters…"/>}
    {chapters && (chapters.length ? <form className="screen-card mock-builder" onSubmit={start}>
      <div className="mock-builder-fields">
        <label>Maximum questions<input type="number" min="1" max="100" required value={count || ''} onChange={event => setCount(Number(event.target.value))}/></label>
        <label>Question filter<select value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="all">All questions</option><option value="new">Unanswered in practice</option><option value="incorrect">Missed in practice</option><option value="saved">Saved questions</option>
        </select></label>
      </div>
      <fieldset className="practice-chapter-picker"><legend>Chapters</legend><p>Leave the chapters unchecked to include all chapters.</p>
        <ChapterGroups chapters={chapters}>{group => group.map(chapter => <label className="check" key={chapter.name}><input type="checkbox" checked={selected.includes(chapter.name)} onChange={event => {
          setSelected(current => event.target.checked ? [...current, chapter.name] : current.filter(name => name !== chapter.name))
        }}/>{chapter.name} ({chapter.questionCount})</label>)}</ChapterGroups>
      </fieldset>
      <button className="gold-button" disabled={!Number.isInteger(count) || count < 1 || count > 100}>Start practice</button>
    </form> : <p>No published questions are available yet.</p>)}
  </ScreenLayout>
}
