import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../shared/api'
import { masterclassSlots } from '../../shared/config/masterclass'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'

type SearchResults = { chapters: { id: string; title: string }[]; questions: { id: string; title: string; chapter: string }[]; packs: { chapterCode: string; title: string }[] }
export function StudentSearch() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const [text, setText] = useState(query)
  const [result, setResult] = useState<SearchResults>()
  const [error, setError] = useState('')
  useEffect(() => {
    setResult(undefined); setError('')
    if (!query) return
    const controller = new AbortController()
    api<SearchResults>('/student/search?q=' + encodeURIComponent(query), { signal: controller.signal }, false, true).then(setResult).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [query])
  const videos = query ? masterclassSlots.filter(video => video.title.toLowerCase().includes(query.toLowerCase())) : []
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Search</h1><p>Find chapters, questions, Revision Packs and planned Masterclass lessons.</p></div>
    <form className="screen-card" onSubmit={event => { event.preventDefault(); setParams(text.trim() ? { q: text.trim() } : {}) }}>
      <label>Search study materials<input type="search" value={text} onChange={event => setText(event.target.value)} maxLength={120} required minLength={2}/></label>
      <button className="gold-button">Search</button>
    </form>
    <ErrorMessage text={error}/>
    {query && !result && !error && <LoadingState label="Searching…"/>}
    {result && <section className="screen-card workspace-section">
      <h2>Results for {query}</h2>
      <ul className="workspace-list">
        {result.chapters.map(item => <li key={'note-' + item.id}><Link to={'/app/chapters/' + item.id}>{item.title}</Link> · Chapter</li>)}
        {result.questions.map(item => <li key={'question-' + item.id}><Link to={'/practice?' + new URLSearchParams({ chapter: item.chapter, question: item.id })}>{item.title}</Link> · Question</li>)}
        {result.packs.map(item => <li key={'pack-' + item.chapterCode}><Link to={'/app/revise/' + encodeURIComponent(item.chapterCode)}>{item.title}</Link> · Revision Pack</li>)}
        {videos.map(item => <li key={'video-' + item.number}><Link to={'/app/videos#lesson-' + item.number}>{item.title}</Link> · Planned lesson</li>)}
      </ul>
      {!(result.chapters.length || result.questions.length || result.packs.length || videos.length) && <p>No materials match this search.</p>}
    </section>}
  </ScreenLayout>
}

export function Refer() {
  const [referral, setReferral] = useState<{ code: string; signups: number }>()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api<{ code: string; signups: number }>('/student/referral', { signal: controller.signal }, false, true).then(setReferral).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [])
  const invite = referral ? new URL('/signup?ref=' + referral.code, window.location.origin).href : undefined
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Refer a friend</h1><p>Share RoyalPrep with a colleague preparing for the MRCS.</p></div>
    <ErrorMessage text={error}/>
    {!referral && !error && <LoadingState label="Loading your referral link…"/>}
    {invite && referral && <section className="screen-card">
      <label>Your invitation link<input readOnly value={invite} onFocus={event => event.target.select()}/></label>
      <div className="workspace-actions">
        <button className="gold-button" type="button" onClick={async () => {
          try { await navigator.clipboard.writeText(invite); setMessage('Link copied.') }
          catch { setMessage('Select and copy the invitation link above.') }
        }}>Copy link</button>
        <a className="outline-button" href={`https://wa.me/?text=${encodeURIComponent(invite)}`}>Share on WhatsApp</a>
        <a className="outline-button" href={`https://t.me/share/url?url=${encodeURIComponent(invite)}`}>Share on Telegram</a>
      </div>
      <p role="status">{message}</p>
      <p>{referral.signups} confirmed {referral.signups === 1 ? 'signup' : 'signups'}.</p>
    </section>}
  </ScreenLayout>
}
