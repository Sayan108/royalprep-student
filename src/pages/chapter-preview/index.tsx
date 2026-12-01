import { ArrowLeft } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { LoadingState } from '../../shared/ui/loading-state'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorMessage } from '../../shared/ui/error-message/index'
import { ScreenLayout } from '../../widgets/screen-layout/index'
import { chapterNotesEnabled } from '../../shared/config/index'
import { chapterIcon } from '../../entities/chapter/icons'
import type { PracticeChapter } from '../../entities/chapter/syllabus'
import type { ChapterSummary } from '../../entities/chapter'
import { api } from '../../shared/api/index'

const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function ChapterPreview() {
  const { chapter } = useParams()
  const [chapters, setChapters] = useState<PracticeChapter[]>()
  const [notes, setNotes] = useState<ChapterSummary[]>()
  const [notesError, setNotesError] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api<PracticeChapter[]>('/public/chapters', { signal: controller.signal }).then(setChapters)
      .catch(e => { if (!controller.signal.aborted) setError((e as Error).message) })
    if (chapterNotesEnabled) {
      api<ChapterSummary[]>('/student/chapters', { signal: controller.signal }, false, true).then(setNotes)
        .catch(e => { if (!controller.signal.aborted) setNotesError((e as Error).message) })
    }
    return () => controller.abort()
  }, [])
  const matches = (title: string) => title === chapter || Boolean(chapter && slug(title) === slug(chapter))
  const item = chapters?.find(value => matches(value.name))
  const publishedNotes = notes?.find(value => matches(value.title))
  return <ScreenLayout><p className="screen-kicker">COURSE CATALOG</p>
    <Link to="/course"><Icon icon={ArrowLeft}/> All chapters</Link>
    <ErrorMessage text={error}/>
    {(!chapters && !error) || (chapterNotesEnabled && !notes && !notesError) ? <LoadingState label="Loading chapter..."/> : item || publishedNotes ? <section className="screen-card workspace-section">
      <h1><Icon icon={chapterIcon(publishedNotes?.group ?? item?.group, publishedNotes?.code ?? item?.code)}/> {item?.name ?? publishedNotes?.title}</h1>
      {item && <p>{item.questionCount} published practice {item.questionCount === 1 ? 'question' : 'questions'} available.</p>}
      <div className="workspace-actions">
        {publishedNotes && <Link className="outline-button" to={'/app/chapters/' + publishedNotes.id}>Read chapter notes</Link>}
        {item && <Link className="screen-button" to={'/practice?chapter=' + encodeURIComponent(item.name)}>Practice this chapter</Link>}
      </div>
    </section> : !error && <section className="screen-card"><h1>Chapter not found</h1><p>This chapter is not currently published.</p></section>}
  </ScreenLayout>
}
