import { ArrowRight, Bookmark, CircleHelp, Flag, Headphones, Layers, Repeat, Star } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message'
import { LoadingState } from '../../shared/ui/loading-state'
import { ScreenLayout } from '../../widgets/screen-layout'
import { LearningResourceList } from '../../features/learning-resource-list'
import { RadioPlayer } from '../../widgets/radio-player'
import { ChapterGroups } from '../../entities/chapter/groups'
import type { ChapterPlacement } from '../../entities/chapter/syllabus'
import '../../shared/styles/library.css'

const resources = [
  { icon: Repeat, title: 'Revision Packs', text: 'Review the key points from each chapter', route: '/app/revise', tone: 'learn' },
  { icon: CircleHelp, title: 'Exam recalls', text: 'Revisit topics from previous sittings', route: '/app/recalls', tone: 'practice' },
  { icon: Star, title: 'Fawzia sheet', text: 'Practise questions based on Fawzia sheet concepts', route: '/app/fawzia', tone: 'retain' },
  { icon: Layers, title: 'Flashcards', text: 'Use shared decks or review your own cards', route: '/app/flashcards', tone: 'plan' },
  { icon: Headphones, title: 'RoyalPrep Radio', text: 'Listen to the free sample episode', route: '/app/audio', tone: 'learn' },
  { icon: Flag, title: 'Last week & exam eve', text: 'Plan your final review', route: '/app/lastweek', tone: 'retain' },
  { icon: Bookmark, title: 'Saved', text: 'Find the questions and resources you bookmarked', route: '/app/saved', tone: 'plan' },
]

export function LearningResources() {
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Learning resources</h1><p>Choose a resource for your next study session.</p></div>
    <div className="workspace-grid">{resources.map(resource => <Link className={`screen-card workspace-tile tile-${resource.tone}`} to={resource.route} key={resource.route}>
      <strong><Icon icon={resource.icon}/> {resource.title}</strong><p>{resource.text}</p>
    </Link>)}</div>
    <section className="workspace-section"><h2>Published resources</h2><LearningResourceList/></section>
  </ScreenLayout>
}

type Pack = ChapterPlacement & { chapterCode: string; title: string }

export function RevisionPacks() {
  const [packs, setPacks] = useState<Pack[]>()
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    api<Pack[]>('/student/handover/revision-packs', { signal: controller.signal }, false, true).then(setPacks).catch((error: Error) => {
      if (!controller.signal.aborted) setError(error.message)
    })
    return () => controller.abort()
  }, [])
  const filtered = packs?.filter(pack => `${pack.title} ${pack.chapterCode} ${pack.groupLabel ?? ''}`.toLowerCase().includes(query.trim().toLowerCase()))
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Revision Packs</h1><p>Review a chapter’s key points and test your recall.</p></div>
    <label className="library-search">Find a pack<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search by chapter or code"/></label>
    <ErrorMessage text={error}/>
    {!packs && !error && <LoadingState label="Loading revision packs…"/>}
    {filtered && (filtered.length ? <ChapterGroups chapters={filtered}>{group => <div className="revision-pack-grid">{group.map(pack => <Link className="screen-card revision-pack-card" to={`/app/revise/${encodeURIComponent(pack.chapterCode)}`} key={pack.chapterCode}>
      <span className="revision-pack-code">{pack.chapterCode}</span>
      <strong>{pack.title}</strong>
      <Icon icon={ArrowRight} size={18}/>
    </Link>)}</div>}</ChapterGroups> :
      <p>{packs?.length ? 'No revision packs match your search.' : 'No revision packs are available yet.'}</p>)}
    <section className="workspace-section"><LearningResourceList kinds="revision-pack"/></section>
  </ScreenLayout>
}

export function Radio() {
  return <ScreenLayout>
    <div className="workspace-heading"><h1>RoyalPrep Radio</h1><p>Listen to story-style revision between study sessions.</p></div>
    <RadioPlayer/>
    <section className="workspace-section"><LearningResourceList kinds="radio"/></section>
  </ScreenLayout>
}

const reviewPlan = [
  'Take a timed mock and review every missed question.',
  'Read Revision Packs for your three weakest chapters.',
  'Review anatomy flashcards and exam recalls.',
  'Take another timed mock and compare your results.',
  'Review physiology and pathology Revision Packs.',
  'Revisit your mistakes and any flagged questions.',
  'Keep revision light and prepare for exam day.',
]
const examChecklist = ['Check your booking confirmation', 'Check your college’s identification requirements', 'Plan your route to the test centre', 'Set an alarm and prepare what you need']

export function LastWeek() {
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Last week & exam eve</h1><p>Make a plan for your final seven days of revision.</p></div>
    <div className="workspace-grid workspace-grid-two">
      <section className="screen-card"><h2>The last seven days</h2><ol>{reviewPlan.map(item => <li key={item}>{item}</li>)}</ol></section>
      <section className="screen-card"><h2>Exam-eve checklist</h2>{examChecklist.map(item => <label className="check" key={item}><input type="checkbox"/>{item}</label>)}</section>
    </div>
    <section className="workspace-section"><LearningResourceList kinds="last-week,exam-eve"/></section>
  </ScreenLayout>
}
