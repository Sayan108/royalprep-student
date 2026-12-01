import { ArrowLeft, ArrowRight, BookOpen, ListTree } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../../shared/api'
import { dateLabel, examSource, sittings } from '../../shared/config/exams'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { SandboxedDocument } from '../../shared/ui/sandboxed-document'
import { ScreenLayout } from '../../widgets/screen-layout'
import { RadioPlayer } from '../../widgets/radio-player'
import { FreeQuestion } from '../../widgets/free-question'
import { ChapterGroups } from '../../entities/chapter/groups'
import { chapterIcon } from '../../entities/chapter/icons'
import { chapterHeadingText, withChapterHeadingIcons } from '../../entities/chapter/note-icons'
import type { ChapterPlacement } from '../../entities/chapter/syllabus'
import founder from '../../shared/assets/founder-bismoy.jpg'

type CourseChapter = ChapterPlacement & { id: string; title: string; practiceChapter: string; slug?: string; subject?: string; summary?: string; freeSample?: boolean; toc?: { title: string; previouslyAsked: boolean }[] }
const publicChapters = (signal: AbortSignal) => api<CourseChapter[]>('/public/course-catalog', { signal })
const chapterLink = (chapter: CourseChapter) => chapter.slug ? '/mrcs-part-a/' + encodeURIComponent(chapter.slug) : '/app/chapters/' + chapter.id

function downloadCalendar(date: string, applyBy: string) {
  const event = (day: string, title: string) => ['BEGIN:VEVENT', `UID:${day}-${title.startsWith('Apply') ? 'apply' : 'exam'}@royalprep.in`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`, `DTSTART;VALUE=DATE:${day.replace(/-/g, '')}`, `SUMMARY:${title}`, 'END:VEVENT'].join('\r\n')
  const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RoyalPrep//MRCS Sittings//EN', event(date, 'MRCS Part A exam'), event(applyBy, 'Apply by: MRCS Part A'), 'END:VCALENDAR', ''].join('\r\n')
  const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar' }))
  const link = document.createElement('a')
  link.href = url; link.download = `mrcs-part-a-${date}.ics`; link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function LeadForm({ source }: { source: 'contact' | 'study-plan' | 'exam-dates' | 'eligibility' | 'part-b' }) {
  const [contact, setContact] = useState('')
  const [consent, setConsent] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      await api('/public/leads', { method: 'POST', body: JSON.stringify({ contact, source, consent }) })
      setMessage('Your contact preference was saved.'); setContact('')
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to save your contact.') }
    finally { setBusy(false) }
  }
  return <form className="screen-card workspace-section" onSubmit={submit}>
    <h2>Study and exam updates</h2>
    <label>Email or WhatsApp number<input value={contact} required maxLength={254} onChange={event => setContact(event.target.value)} placeholder="Email or +country code and number"/></label>
    <label className="check"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/>I’d like RoyalPrep to send me updates.</label>
    <ErrorMessage text={error}/>{message && <p role="status">{message}</p>}
    <button className="outline-button" disabled={busy || !consent}>Save my preference</button>
  </form>
}

export function CourseCatalog() {
  const { chapter } = useParams()
  const [chapters, setChapters] = useState<CourseChapter[]>()
  const [sample, setSample] = useState<{ title: string; documentHtml: string }>()
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    publicChapters(controller.signal).then(setChapters).catch((error: Error) => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [])
  const selected = chapters?.find(item => item.slug === chapter)
  useEffect(() => {
    setSample(undefined)
    if (!selected?.freeSample || !selected.slug) return
    const controller = new AbortController()
    api<{ title: string; documentHtml: string }>('/public/course-catalog/' + encodeURIComponent(selected.slug) + '/sample', { signal: controller.signal })
      .then(setSample).catch((error: Error) => { if (!controller.signal.aborted) setError(error.message) })
    return () => controller.abort()
  }, [selected])
  const sampleHtml = useMemo(() => sample ? withChapterHeadingIcons(sample.documentHtml) : undefined, [sample])
  const filtered = chapters?.filter(item => `${item.title} ${item.groupLabel ?? ''} ${item.code ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
  return <ScreenLayout navigation={false}>
    <div className="public-page">
      <p><Link to={chapter ? '/mrcs-part-a' : '/'}><Icon icon={ArrowLeft}/> {chapter ? 'All chapters' : 'RoyalPrep home'}</Link></p>
      <div className="workspace-heading"><h1><Icon icon={selected ? chapterIcon(selected.group, selected.code) : BookOpen}/> {selected?.title ?? 'MRCS Part A'}</h1><p>{selected?.summary ?? 'Explore the chapter notes, practice questions and timed mocks for MRCS Part A.'}</p></div>
      <ErrorMessage text={error}/>
      {!chapters && !error && <LoadingState label="Loading the course…"/>}
      {chapter ? selected ? <>
        <div className="workspace-actions">
          <Link className="gold-button" to={'/app/chapters/' + selected.id}>Read chapter notes</Link>
          <Link className="outline-button" to={'/practice?chapter=' + encodeURIComponent(selected.practiceChapter)}>Practise this chapter</Link>
        </div>
        {Boolean(selected.toc?.length) && <section className="screen-card workspace-section"><h2><Icon icon={ListTree}/> In this chapter</h2><ul>{selected.toc!.map((item, index) => <li key={index}><Icon icon={ListTree}/> {chapterHeadingText(item.title).trim()}{item.previouslyAsked && ' · Previously asked'}</li>)}</ul></section>}
        {sample && sampleHtml && <div className="workspace-section"><h2>Free chapter sample</h2><SandboxedDocument title={sample.title} documentHtml={sampleHtml}/></div>}
      </> : chapters && <p>This chapter is outside the current published catalog.</p> : <>
        <div className="workspace-actions"><Link className="gold-button" to="/signup">Start free</Link><Link className="outline-button" to="/mrcs-exam-dates">Exam dates</Link></div>
        <label className="library-search">Find a chapter<input type="search" value={query} onChange={event => setQuery(event.target.value)}/></label>
        {filtered && <ChapterGroups chapters={filtered}>{group => <div className="workspace-grid">{group.map(item => <Link className="screen-card workspace-tile" to={chapterLink(item)} key={item.id}>
          <strong><Icon icon={chapterIcon(item.group, item.code)}/> {item.title}</strong>{(item.code || item.freeSample) && <p>{[item.code, item.freeSample ? 'Free sample' : null].filter(Boolean).join(' · ')}</p>}
        </Link>)}</div>}</ChapterGroups>}
        {filtered?.length === 0 && <p>No chapters match.</p>}
      </>}
    </div>
  </ScreenLayout>
}

const faq = [
  ['What is RoyalPrep?', 'RoyalPrep is an independent MRCS preparation platform. It includes illustrated notes, questions, mocks and revision tools.'],
  ['Can I start for free?', 'Yes. Create an account for free access to all published study content.'],
  ['What is a Grand Mock?', 'A weekly full-length Paper 1 mock with a leaderboard and a personal percentile.'],
  ['Is RoyalPrep free?', 'All RoyalPrep study content is currently free with a student account.'],
]
const policy = {
  privacy: { title: 'Privacy policy', blocks: [
    ['Your study data', 'RoyalPrep stores your email, profile preferences, saved study activity and payment order references. You can download study data from Profile and privacy.'],
    ['Rankings and preferences', 'Grand Mock rankings display a nickname by default. You can opt in to showing your name. Study reminders follow your account preference.'],
    ['Service providers', 'Configured email, payment and tutor providers process the information needed for their service. Use the tutor for exam study and leave patient details out.'],
    ['Data questions', 'For privacy requests, contact privacy@royalprep.in.'],
  ] },
  terms: { title: 'Terms of use', blocks: [
    ['Using RoyalPrep', 'Use your own account and keep sign-in codes private. Notes and questions are for personal exam preparation.'],
    ['Study materials', 'RoyalPrep is independent of the Royal Colleges. Use the college’s official information for applications and eligibility.'],
    ['Study access', 'All study content is currently free with a student account.'],
  ] },
  refunds: { title: 'Refunds and cancellations', blocks: [
    ['Request a review', 'Contact support@royalprep.in with the order reference for a duplicate payment, failed access or refund request.'],
    ['Cancellation', 'Leaving checkout before completing payment cancels the checkout flow. Paid passes are fixed term.'],
  ] },
  delivery: { title: 'Digital delivery', blocks: [
    ['Previous payments', 'Contact support with your order reference if you have a question about a past payment.'],

  ] },
} as const

type PublicPage = 'dates' | 'college' | 'part-b' | 'about' | 'contact' | 'faq' | 'blog' | 'radio' | 'free' | keyof typeof policy
const titles: Record<PublicPage, string> = {
  dates: 'MRCS Part A exam dates', college: 'Compare the Royal Colleges', 'part-b': 'MRCS Part B', about: 'About RoyalPrep', contact: 'Contact us',
  faq: 'Frequently asked questions', blog: 'MRCS exam guide', radio: 'RoyalPrep Radio', free: 'Free study tools',
  privacy: policy.privacy.title, terms: policy.terms.title, refunds: policy.refunds.title, delivery: policy.delivery.title,
}
const guides = [
  ['/mrcs-exam-dates', 'Exam dates and application deadlines'], ['/tools/mrcs-eligibility-calculator', 'Eligibility calculator'], ['/guides/rcs-england-vs-edinburgh-vs-glasgow-vs-ireland', 'Royal College comparison'],
  ['/tools/orientation', 'Orientation guide'], ['/tools/planner', 'Study planner'], ['/radio', 'RoyalPrep Radio'], ['/app/mocks/grand', 'Free Grand Mock'],
]

export function PublicResources({ page }: { page: PublicPage }) {
  const legal = page === 'privacy' || page === 'terms' || page === 'delivery' || page === 'refunds' ? policy[page] : undefined
  return <ScreenLayout navigation={false}>
    <div className="public-page">
      <p><Link to="/"><Icon icon={ArrowLeft}/> RoyalPrep home</Link></p>
      <div className="workspace-heading"><h1>{titles[page]}</h1></div>
      {page === 'dates' && <>
        <p>England sittings listed by the Royal College of Surgeons. Check its site for application status and fees.</p>
        <div className="workspace-grid">{sittings.map(sitting => <article className="screen-card" key={sitting.date}>
          <h2>{dateLabel(sitting.date)}</h2><p>Apply by {dateLabel(sitting.applyBy)}{Date.parse(sitting.applyBy + 'T23:59:59Z') < Date.now() && ' · Registration closed'}</p>
          <button className="outline-button" onClick={() => downloadCalendar(sitting.date, sitting.applyBy)}>Add to calendar</button>
        </article>)}</div>
        <p><a href={examSource}>Check official dates and fees</a></p><LeadForm source="exam-dates"/>
      </>}
      {page === 'college' && <div className="workspace-grid">{[
        ['Royal College of Surgeons of England', 'https://www.rcseng.ac.uk/'], ['Royal College of Surgeons of Edinburgh', 'https://www.rcsed.ac.uk/'],
        ['Royal College of Physicians and Surgeons of Glasgow', 'https://rcpsg.ac.uk/'], ['Royal College of Surgeons in Ireland', 'https://www.rcsi.com/'],
      ].map(([name, url]) => <section className="screen-card" key={url}><h2>{name}</h2><a href={url}>Check dates, venues and fees</a></section>)}</div>}
      {page === 'part-b' && <><p>The RoyalPrep MRCS Part B course is in development.</p><Link className="outline-button" to="/mrcs-part-a">Explore Part A</Link><LeadForm source="part-b"/></>}
      {page === 'about' && <article className="screen-card workspace-row"><img className="public-founder" src={founder} alt="Dr Bismoy Mondal" width="112" height="112"/><div><h2>Dr Bismoy Mondal</h2><p>Consultant neurosurgeon, medical author and founder of RoyalPrep.</p><p>RoyalPrep is written by surgeons who have passed the MRCS.</p></div></article>}
      {page === 'contact' && <section className="screen-card"><h2>RoyalPrep support</h2><p><a href="mailto:support@royalprep.in">support@royalprep.in</a></p><p>Include your order reference when asking about a payment.</p></section>}
      {page === 'faq' && <section className="screen-card public-faq">{faq.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</section>}
      {(page === 'free' || page === 'blog') && <div className="workspace-grid">{guides.slice(0, page === 'blog' ? 3 : guides.length).map(([path, label]) => <Link className="screen-card workspace-tile" key={path} to={path}><strong>{label} <Icon icon={ArrowRight}/></strong></Link>)}</div>}
      {page === 'free' && <div className="workspace-section"><FreeQuestion/><LeadForm source="study-plan"/></div>}
      {page === 'radio' && <><p>Learn on the move with story-style revision audio.</p><RadioPlayer/><p><Link to="/app/audio">Open the student audio library</Link></p></>}
      {legal && <article className="screen-card">{legal.blocks.map(([heading, copy]) => <section key={heading}><h2>{heading}</h2><p>{copy}</p></section>)}</article>}
    </div>
  </ScreenLayout>
}
