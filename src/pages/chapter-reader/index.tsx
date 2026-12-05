import { ArrowLeft, BookmarkCheck, ClipboardPenLine, List, ListTree, Lock, MessageCircle, RotateCcw } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { SnackbarMessage } from '../../shared/ui/snackbar'
import { LoadingState } from '../../shared/ui/loading-state'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorMessage } from '../../shared/ui/error-message/index'
import { ScreenLayout } from '../../widgets/screen-layout/index'
import type { ChapterProgress, ChapterSummary, StudentChapter } from '../../entities/chapter'
import { ApiError, api } from '../../shared/api/index'
import { SandboxedDocument } from '../../shared/ui/sandboxed-document'
import { chapterHeadingText, withChapterHeadingIcons } from '../../entities/chapter/note-icons'
import '../../shared/styles/library.css'

export function ChapterReader({ byCode = false }: { byCode?: boolean }) {
  const params = useParams()
  const [chapterId, setChapterId] = useState<string>()
  const id = byCode ? chapterId : params.id
  const [chapter, setChapter] = useState<StudentChapter>()
  const [locked, setLocked] = useState<ChapterSummary>()
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!byCode) return
    const controller = new AbortController()
    setChapterId(undefined); setChapter(undefined); setLoading(true); setError('')
    api<{ code?: string; id: string }[]>('/public/course-catalog', { signal: controller.signal }).then(items => {
      const item = items.find(item => item.code === params.code || item.id === params.code)
      if (item) setChapterId(item.id)
      else { setError('This chapter is outside the current published catalog.'); setLoading(false) }
    }).catch((error: Error) => { if (!controller.signal.aborted) { setError(error.message); setLoading(false) } })
    return () => controller.abort()
  }, [byCode, params.code])
  const load = useCallback(async (signal?: AbortSignal) => {
    if (!id) return
    setLoading(true); setError(''); setLocked(undefined)
    try { setChapter(await api<StudentChapter>('/student/chapters/' + encodeURIComponent(id), { signal }, false, true)) }
    catch (e) {
      if (signal?.aborted) return
      try {
        if (e instanceof ApiError && e.status === 402) {
          const summaries = await api<ChapterSummary[]>('/student/chapters', { signal }, false, true)
          const summary = summaries.find(item => item.id === id)
          if (summary && !signal?.aborted) { setLocked(summary); return }
        }
        throw e
      } catch (error) {
        if (!signal?.aborted) setError(error instanceof Error ? error.message : 'Unable to load this chapter.')
      }
    }
    finally { if (!signal?.aborted) setLoading(false) }
  }, [id])
  useEffect(() => {
    const controller = new AbortController()
    setChapter(undefined); setLocked(undefined); setMessage('')
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  async function save(sectionId: string) {
    if (!id || !chapter) return
    setBusy(true); setError(''); setMessage('')
    try {
      const progress = await api<ChapterProgress>('/student/chapters/' + encodeURIComponent(id) + '/progress', {
        method: 'PUT', body: JSON.stringify({ expectedVersion: chapter.progress?.version ?? 0, revision: chapter.revision, sectionId }),
      }, false, true)
      setChapter({ ...chapter, progress }); setMessage('Reading position saved.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to save reading position.') }
    finally { setBusy(false) }
  }
  const sourceHtml = chapter?.content.documentHtml
  const noteHtml = useMemo(() => sourceHtml ? withChapterHeadingIcons(sourceHtml) : undefined, [sourceHtml])
  const savedSection = chapter?.content.sections.find(section => section.id === chapter.progress?.sectionId)
  return <ScreenLayout>
    <header className="chapter-reader-header">
      <div className="chapter-reader-toolbar">
        <Link className="chapter-reader-back" to="/app/chapters" aria-label="Back to chapters" title="Back to chapters"><Icon icon={ArrowLeft} size={20}/><span>Back</span></Link>
        {!loading && !locked && chapter && <div className="chapter-reader-actions" role="group" aria-label="Chapter actions">
          {chapter.content.practiceChapter && <Link className="screen-button" to={'/practice?chapter=' + encodeURIComponent(chapter.content.practiceChapter)} aria-label="Practise this chapter" title="Practise this chapter"><Icon icon={ClipboardPenLine} size={20}/><span>Practise</span></Link>}
          {chapter.content.catalog?.revisePack && <Link className="outline-button" to={'/app/revise/' + encodeURIComponent(chapter.content.catalog.code)} aria-label="Revision pack" title="Revision pack"><Icon icon={RotateCcw} size={20}/><span>Revise</span></Link>}
          <Link className="outline-button" to="/app/tutor" aria-label="Ask the tutor" title="Ask the tutor"><Icon icon={MessageCircle} size={20}/><span>Tutor</span></Link>
          {noteHtml && chapter.content.sections[0] && <button className="outline-button" type="button" aria-label="Mark as last read" title="Mark as last read" disabled={busy} onClick={() => void save(chapter.content.sections[0].id)}><Icon icon={BookmarkCheck} size={20}/><span>Last read</span></button>}
        </div>}
      </div>
      {!loading && (locked || chapter) && <h1>{locked?.title ?? chapter?.content.title}</h1>}
    </header>
    <ErrorMessage text={error}/>{error && <button className="outline-button" onClick={() => void load()} disabled={loading || busy}>Reload chapter</button>}
    <SnackbarMessage message={message}/>
    {loading ? <LoadingState label="Loading chapter…"/> : locked ? <>
      <section className="screen-card tile-learn">
        <h2><Icon icon={Lock}/> Chapter notes unavailable</h2>
        {!!locked.sectionTitles?.length && <><h3>Sections in this chapter</h3><ol>{locked.sectionTitles.map((title, index) => <li key={index}><Icon icon={ListTree}/> {chapterHeadingText(title).trim()}</li>)}</ol></>}
        <Link className="outline-button" to="/app/chapters">Back to chapters</Link>
      </section>
    </> : chapter && <>
      {noteHtml ? <section className="chapter-notes" aria-label={`${chapter.content.title} chapter notes`}>
        {chapter.progress && <p>{chapter.progress.revision === chapter.revision ? 'Reading started' : 'Notes updated since your last visit'}</p>}
        <SandboxedDocument title={`${chapter.content.title} chapter notes`} documentHtml={noteHtml} expandToContent/>
      </section> : <>
        {chapter.progress && (savedSection ? <p>Last read · <a href={'#section-' + savedSection.id}>{savedSection.title}</a>{chapter.progress.revision !== chapter.revision && ' (chapter updated since your last visit)'}</p> : <p>Your saved section is no longer available in this revision.</p>)}
        <nav className="screen-card chapter-reader-nav" aria-label="Chapter sections">
          <h2><Icon icon={List}/> Contents</h2>
          <ol>{chapter.content.sections.map(section => <li key={section.id}><a href={'#section-' + section.id}>{chapterHeadingText(section.title).trim()}</a></li>)}</ol>
        </nav>
        <div className="chapter-sections">{chapter.content.sections.map(section => <section id={'section-' + section.id} className="screen-card" key={section.id}>
          <h2><Icon icon={ListTree}/> {chapterHeadingText(section.title).trim()}</h2><p className="chapter-section-text">{section.body}</p>
          <button className="outline-button chapter-reader-icon-button" type="button" aria-label={`Mark ${chapterHeadingText(section.title).trim()} as last read`} title="Mark as last read" disabled={busy} onClick={() => void save(section.id)}><Icon icon={BookmarkCheck} size={20}/><span>Mark as last read</span></button>
        </section>)}</div>
      </>}
    </>}
  </ScreenLayout>
}
