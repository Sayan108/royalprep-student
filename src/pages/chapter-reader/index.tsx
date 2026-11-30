import { ArrowLeft } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { SnackbarMessage } from '../../shared/ui/snackbar'
import { LoadingState } from '../../shared/ui/loading-state'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ErrorMessage } from '../../shared/ui/error-message/index'
import { ScreenLayout } from '../../widgets/screen-layout/index'
import type { ChapterProgress, StudentChapter } from '../../entities/chapter'
import { api } from '../../shared/api/index'
import { SandboxedDocument } from '../../shared/ui/sandboxed-document'
import '../../shared/styles/library.css'

export function ChapterReader({ byCode = false }: { byCode?: boolean }) {
  const params = useParams()
  const [chapterId, setChapterId] = useState<string>()
  const id = byCode ? chapterId : params.id
  const [chapter, setChapter] = useState<StudentChapter>()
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
    setLoading(true); setError('')
    try { setChapter(await api<StudentChapter>('/student/chapters/' + encodeURIComponent(id), { signal }, false, true)) }
    catch (e) { if (!signal?.aborted) setError(e instanceof Error ? e.message : 'Unable to load this chapter.') }
    finally { if (!signal?.aborted) setLoading(false) }
  }, [id])
  useEffect(() => {
    const controller = new AbortController()
    setChapter(undefined); setMessage('')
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
  const savedSection = chapter?.content.sections.find(section => section.id === chapter.progress?.sectionId)
  return <ScreenLayout>
    <p><Link to="/app/chapters"><Icon icon={ArrowLeft}/> Chapters</Link></p>
    <ErrorMessage text={error}/>{error && <button className="outline-button" onClick={() => void load()} disabled={loading || busy}>Reload chapter</button>}
    <SnackbarMessage message={message}/>
    {loading ? <LoadingState label="Loading chapter..."/> : chapter && <>
      <p className="screen-kicker">CHAPTER NOTES</p><h1>{chapter.content.title}</h1>
      {chapter.content.documentHtml ? <>
        {chapter.progress && <p>This chapter is marked as last read{chapter.progress.revision !== chapter.revision && ' (chapter updated since your last visit)'}.</p>}
        <SandboxedDocument title={`${chapter.content.title} chapter notes`} documentHtml={chapter.content.documentHtml}/>
        <p><button className="outline-button" disabled={busy} onClick={() => void save(chapter.content.sections[0].id)}>Mark chapter as last read</button></p>
      </> : <>
      {chapter.progress && (savedSection ? <p>Last read: <a href={'#section-' + savedSection.id}>{savedSection.title}</a>{chapter.progress.revision !== chapter.revision && ' (chapter updated since your last visit)'}</p> : <p>Your saved section is no longer available in this revision.</p>)}
      <nav aria-label="Chapter sections"><ul>{chapter.content.sections.map(section => <li key={section.id}><a href={'#section-' + section.id}>{section.title}</a></li>)}</ul></nav>
      <div className="chapter-sections">{chapter.content.sections.map(section => <section id={'section-' + section.id} className="screen-card" key={section.id}>
        <h2>{section.title}</h2><p className="chapter-section-text">{section.body}</p>
        <button className="outline-button" disabled={busy} onClick={() => void save(section.id)}>Mark last read</button>
      </section>)}</div>
      </>}
      {chapter.content.practiceChapter && <p><Link className="screen-button" to={'/practice?chapter=' + encodeURIComponent(chapter.content.practiceChapter)}>Practice this chapter</Link></p>}
    </>}
  </ScreenLayout>
}
