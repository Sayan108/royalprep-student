import { LoadingState } from '../../shared/ui/loading-state'
import { Bookmark, BookOpen, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ErrorMessage } from '../../shared/ui/error-message/index'
import { ScreenLayout } from '../../widgets/screen-layout/index'
import { chapterNotesEnabled } from '../../shared/config/index'
import { api } from '../../shared/api/index'
import type { ChapterSummary } from '../../entities/chapter'
import { groupChapters, type PracticeChapter, type ChapterPlacement } from '../../entities/chapter/syllabus'
import { ChapterGroups } from '../../entities/chapter/groups'
import { Icon } from '../../shared/ui/icon'
import '../../shared/styles/library.css'

type Entry = ChapterPlacement & { key: string; name: string; practice?: PracticeChapter; notes: ChapterSummary[] }

export function ChapterLibrary() {
  const [params] = useSearchParams()
  const [chapters, setChapters] = useState<PracticeChapter[]>([])
  const [query, setQuery] = useState(params.get('search') ?? '')
  const [paper, setPaper] = useState(1)
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false)
  const bookmarkKey = 'rp-chapter-bookmarks:' + (sessionStorage.getItem('rp-student-email') ?? '')
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(bookmarkKey) ?? '[]')
      return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === 'string') : []
    } catch { return [] }
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notes, setNotes] = useState<ChapterSummary[]>()
  const [notesError, setNotesError] = useState('')
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setChapters(await api<PracticeChapter[]>('/public/chapters')) }
    catch (e) { setError((e as Error).message) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  const loadNotes = useCallback(async () => {
    setNotes(undefined); setNotesError('')
    try { setNotes(await api<ChapterSummary[]>('/student/chapters', {}, false, true)) }
    catch (e) { setNotesError(e instanceof Error ? e.message : 'Unable to load chapter notes.') }
  }, [])
  useEffect(() => { if (chapterNotesEnabled) void loadNotes() }, [chapterNotesEnabled, loadNotes])
  const catalog = useMemo(() => {
    const entries = new Map<string, Entry>()
    for (const chapter of chapters) {
      const key = chapter.code ?? chapter.name.trim().toLowerCase()
      entries.set(key, { ...chapter, key, practice: chapter, notes: [] })
    }
    for (const note of notes ?? []) {
      const key = note.code ?? (note.practiceChapter || note.title).trim().toLowerCase()
      const entry = entries.get(key) ?? { ...note, key, name: note.title, notes: [] }
      entry.notes.push(note)
      entry.name = entry.notes[0].title
      entries.set(key, entry)
    }
    return [...entries.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [chapters, notes])
  const papers = groupChapters(catalog)
  const activePaper = papers.some(item => item.paper === paper) ? paper : papers[0]?.paper
  const term = query.trim().toLowerCase()
  const filtered = catalog.filter(entry =>
    (term ? `${entry.name} ${entry.groupLabel ?? ''} ${entry.code ?? ''}`.toLowerCase().includes(term) : (entry.paper ?? 0) === activePaper) &&
    (!bookmarkedOnly || bookmarks.includes(entry.key)),
  )
  function toggleBookmark(key: string) {
    const next = bookmarks.includes(key) ? bookmarks.filter(item => item !== key) : [...bookmarks, key]
    setBookmarks(next)
    try { localStorage.setItem(bookmarkKey, JSON.stringify(next)) } catch { /* Keep the current selection in memory. */ }
  }

  return <ScreenLayout>
    <div className="library-heading"><h1><Icon icon={BookOpen}/> Chapters</h1><p>{chapterNotesEnabled ? 'Browse chapter notes and practice by paper and subject.' : 'Browse published practice questions by paper and subject.'}</p></div>
    <div className="chapter-library-tools">
      <label className="library-search"><span><Icon icon={Search}/> Search chapters</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by chapter, code or subject" /></label>
      <button className="outline-button" type="button" aria-pressed={bookmarkedOnly} onClick={() => setBookmarkedOnly(value => !value)}><Icon icon={Bookmark}/> Bookmarked</button>
    </div>
    {papers.length > 0 && <div className="chapter-paper-tabs" role="group" aria-label="Filter chapters by paper">
      {papers.map(item => <button className="outline-button" key={item.paper} type="button" aria-pressed={!term && activePaper === item.paper} onClick={() => { setPaper(item.paper); setQuery('') }}>
        {item.paper ? `Paper ${item.paper}` : 'Other chapters'} <small>{item.groups.reduce((total, group) => total + group.chapters.length, 0)}</small>
      </button>)}
    </div>}
    {chapterNotesEnabled && <><ErrorMessage text={notesError}/>{notesError && <button className="outline-button" type="button" onClick={loadNotes}>Retry chapter notes</button>}
      {!notes && !notesError && <LoadingState label="Loading chapter notes..."/>}</>}
    <ErrorMessage text={error}/>
    {error && <button className="outline-button" type="button" onClick={load} disabled={loading}>Try again</button>}
    {loading && <LoadingState label="Loading chapters..."/>}
    {filtered.length ? <ChapterGroups chapters={filtered}>{entries => <ul className="workspace-grid workspace-list">
      {entries.map(chapter => <li className="screen-card chapter-library-card" key={chapter.key}>
        {chapter.code && <small>{chapter.code}</small>}
        <h4>{chapter.name}</h4><div className="workspace-actions">
          {chapter.notes.map((note, index) => <Link className="screen-button" key={note.id} to={'/app/chapters/' + note.id}>Read notes{chapter.notes.length > 1 ? ` ${index + 1}` : ''}</Link>)}
          {chapter.practice && <Link className="outline-button" to={'/practice?chapter=' + encodeURIComponent(chapter.practice.name)}>Practice ({chapter.practice.questionCount})</Link>}
          <button className="outline-button chapter-bookmark" type="button" aria-label={`Bookmark ${chapter.name}`} aria-pressed={bookmarks.includes(chapter.key)} onClick={() => toggleBookmark(chapter.key)}><Icon icon={Bookmark}/></button>
        </div>
      </li>)}
    </ul>}</ChapterGroups> : !loading && !error && (!chapterNotesEnabled || notes || notesError) && <p>{bookmarkedOnly ? 'No bookmarked chapters here yet.' : catalog.length ? 'No chapters match your search.' : 'No published chapters are available yet.'}</p>}
  </ScreenLayout>
}
