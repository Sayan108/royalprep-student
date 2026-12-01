import { ArrowRight, BookOpen, Brain, CalendarDays, CircleCheck, ClipboardPenLine, Menu, Star, Trophy } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import logo from '../../shared/assets/royalprep-logo-256.png'
import founder from '../../shared/assets/founder-bismoy.jpg'
import { HomeHero } from '../../widgets/home-hero'
import { RadioPlayer } from '../../widgets/radio-player'
import { FreeQuestion } from '../../widgets/free-question'
import { cookiePreferencesEvent } from '../../widgets/cookie-preferences'
import type { GrandSchedule } from '../mocks/grand'
import { dateLabel, sittings } from '../../shared/config/exams'
import type { HeroContent, HeroRevision } from '../../entities/hero'
import { api } from '../../shared/api'
import { chapterIcon, paperIcon } from '../../entities/chapter/icons'
import { groupChapters, type PracticeChapter } from '../../entities/chapter/syllabus'
import '../../shared/styles/home.css'

const defaultHero: HeroContent = {
  eyebrow: 'MRCS PART A',
  headline: 'Prepare for MRCS Part A',
  highlight: 'with RoyalPrep',
  description: 'Read illustrated chapter notes, practise single-best-answer questions and sit timed mocks. Save your progress and pick up where you left off.',
  primaryLabel: 'Create a free account',
  primaryPath: '/signup',
  secondaryLabel: 'Explore the syllabus',
  secondaryPath: '/mrcs-part-a',
}

const papers = [
  { number: 1, title: 'Applied Basic Sciences', topics: 'Anatomy, physiology, pathology, microbiology, pharmacology and statistics.' },
  { number: 2, title: 'Principles of Surgery in General', topics: 'Perioperative care, trauma, emergencies and surgical specialties.' },
]
const pillars = [
  { title: 'Learn', icon: BookOpen, tone: 'learn', text: 'Read the chapter notes and build a study plan around your target date.', label: 'Browse chapters', route: '/mrcs-part-a' },
  { title: 'Practice', icon: ClipboardPenLine, tone: 'practice', text: 'Answer single-best-answer questions, take the daily quiz or build a timed mock.', label: 'Open practice', route: '/app/practice' },
  { title: 'Retain', icon: Brain, tone: 'retain', text: 'Use Revision Packs, flashcards and My Mistakes to revisit what you’ve studied.', label: 'Explore revision', route: '/app/revise' },
]

function Brand() {
  return <Link className="home-brand" to="/" aria-label="RoyalPrep home"><img src={logo} alt=""/><span>Royal<span>Prep</span></span></Link>
}

export function Home() {
  const [chapters, setChapters] = useState<PracticeChapter[]>()
  const [hero, setHero] = useState<HeroContent>(defaultHero)
  const [catalogError, setCatalogError] = useState(false)
  const [request, setRequest] = useState(0)
  const [grand, setGrand] = useState<GrandSchedule>()
  useEffect(() => {
    const controller = new AbortController()
    api<HeroRevision>('/public/site/hero', { signal: controller.signal }).then(revision => setHero(revision.content)).catch(() => {
      if (!controller.signal.aborted) setHero(defaultHero)
    })
    return () => controller.abort()
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    api<PracticeChapter[]>('/public/chapters', { signal: controller.signal }).then(setChapters).catch(() => {
      if (!controller.signal.aborted) setCatalogError(true)
    })
    return () => controller.abort()
  }, [request])
  useEffect(() => {
    const controller = new AbortController()
    api<GrandSchedule>('/public/grand-mock', { signal: controller.signal }).then(setGrand).catch(() => {})
    return () => controller.abort()
  }, [])

  const chapterGroups = groupChapters(chapters ?? [])
  const questionCount = chapters?.reduce((sum, chapter) => sum + chapter.questionCount, 0)
  const signedIn = Boolean(sessionStorage.getItem('rp-student'))
  const start = signedIn ? '/app' : '/signup'
  const startLabel = signedIn ? 'Open dashboard' : 'Create a free account'
  const heroContent = {
    ...hero,
    primaryLabel: startLabel,
    primaryPath: start,
    secondaryLabel: 'Explore the syllabus',
    secondaryPath: '/mrcs-part-a',
  }
  const nextExam = sittings.find(item => Date.parse(item.applyBy + 'T23:59:59Z') >= Date.now())
  return <div className="home">
    <a className="skip-to-content" href="#landing-content">Skip to content</a>
    <header className="home-top">
      <div className="home-wrap home-top-inner">
        <Brand/>
        <nav className="home-desktop-nav" aria-label="Main navigation">
          <Link to="/mrcs-part-a">Syllabus</Link><Link to="/mrcs-exam-dates">Exam dates</Link><Link to="/free">Study tools</Link>
          {!signedIn && <Link to="/login">Log in</Link>}
        </nav>
        <div className="home-top-actions">
          <Link className="home-button home-primary" to={start}>{signedIn ? 'Dashboard' : 'Start free'}</Link>
          <details className="home-mobile-nav">
            <summary aria-label="Menu"><Icon icon={Menu}/> <span>Menu</span></summary>
            <nav aria-label="Mobile navigation"><Link to="/mrcs-part-a">Syllabus</Link><Link to="/mrcs-exam-dates">Exam dates</Link><Link to="/free">Study tools</Link><Link to={signedIn ? '/app/profile' : '/login'}>{signedIn ? 'My profile' : 'Log in'}</Link></nav>
          </details>
        </div>
      </div>
    </header>
    <main id="landing-content" tabIndex={-1}>
      <HomeHero content={heroContent}>
        <div className="home-course">
          <h2>MRCS Part A</h2>
          <p className="home-course-access"><Icon icon={CircleCheck}/> Full access with a free account</p>
          <div className="home-hero-papers">
            {papers.map(paper => <a href={`#paper-${paper.number}`} key={paper.number}>
              <span className="home-hero-paper-icon"><Icon icon={paperIcon(paper.number)} size={20}/></span>
              <span><small>Paper {paper.number}</small><strong>{paper.title}</strong></span>
              <Icon icon={ArrowRight}/>
            </a>)}
          </div>
          {questionCount ? <p className="home-course-fact"><Icon icon={ClipboardPenLine}/> {questionCount.toLocaleString('en-GB')} published practice questions</p> : null}
          {nextExam && <Link className="home-text-link home-course-date" to="/mrcs-exam-dates"><Icon icon={CalendarDays}/> Upcoming sitting · {dateLabel(nextExam.date)}</Link>}
        </div>
      </HomeHero>
      <section className="home-wrap home-section" id="study">
        <div className="home-section-heading"><h2>Learn, practise and retain</h2><p>Study by chapter, then use timed questions and targeted revision to check what you remember.</p></div>
        <div className="home-paths">
          {pillars.map(item => <Link className={`home-path home-${item.tone}`} key={item.title} to={item.route}>
            <span className="home-path-icon"><Icon icon={item.icon} size={23}/></span>
            <h3>{item.title}</h3><p>{item.text}</p>
            <span className="home-text-link">{item.label} <Icon icon={ArrowRight}/></span>
          </Link>)}
        </div>
      </section>
      <section className="home-catalog" id="chapters">
        <div className="home-wrap home-section">
          <div className="home-section-heading"><h2>The MRCS Part A syllabus</h2><Link className="home-text-link" to="/mrcs-part-a">View all chapters <Icon icon={ArrowRight}/></Link></div>
          {catalogError && <p>Practice counts are unavailable. <button className="home-button" type="button" onClick={() => { setCatalogError(false); setRequest(value => value + 1) }}>Try again</button></p>}
          <div className="home-paper-grid">
            {papers.map(paper => {
              const groups = chapterGroups.find(item => item.paper === paper.number)?.groups ?? []
              const examples = groups.slice(0, 3).map(group => group.chapters[0])
              return <article className="home-paper" key={paper.number} id={`paper-${paper.number}`}>
                <span className="home-path-icon"><Icon icon={paperIcon(paper.number)} size={23}/></span>
                <div><p className="home-paper-label">Paper {paper.number}</p><h3>{paper.title}</h3><p>{paper.topics}</p></div>
                {examples.length > 0 && <ul>{examples.map(chapter => <li key={chapter.name}>
                  <Link to={`/practice?chapter=${encodeURIComponent(chapter.name)}`}>
                    <Icon icon={chapterIcon(chapter.group, chapter.code)}/> <span>{chapter.name}</span><small>{chapter.questionCount.toLocaleString('en-GB')} MCQs</small>
                  </Link>
                </li>)}</ul>}
              </article>
            })}
          </div>
        </div>
      </section>
      <div className="home-wrap home-section home-practice-area">
        <FreeQuestion/>
        <div className="home-study-features">
          <article className="home-feature">
            <span className="home-feature-icon"><Icon icon={Trophy} size={24}/></span>
            <div><h2>Grand Mock</h2><p>Sit a full-length Paper 1 and see your standing on the leaderboard.</p>
              {grand && <p><strong>{grand.serverTime >= grand.opensAt && grand.serverTime < grand.closesAt ? 'This week’s mock is open' : `Next mock · ${new Date(grand.nextOpensAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })}`}</strong></p>}
            </div>
            <Link className="home-text-link" to="/app/mocks/grand">View Grand Mock <Icon icon={ArrowRight}/></Link>
          </article>
          <article className="home-feature">
            <span className="home-feature-icon"><Icon icon={Star} size={24}/></span>
            <div><h2>Exam recalls &amp; Fawzia sheet</h2><p>Review questions from previous sittings and revisit commonly tested concepts.</p></div>
            <Link className="home-text-link" to="/app/recalls">Explore recalls <Icon icon={ArrowRight}/></Link>
          </article>
        </div>
      </div>
      <section className="home-radio">
        <div className="home-wrap home-radio-inner">
          <div><h2>RoyalPrep Radio</h2><p>Listen to a revision episode on your commute or between shifts.</p></div>
          <RadioPlayer/>
        </div>
      </section>
      <section className="home-wrap home-section home-about">
        <img src={founder} alt="Dr Bismoy Mondal" width="112" height="112" loading="lazy"/>
        <div><h2>Written by surgeons, for surgeons</h2><p>RoyalPrep is led by <strong>Dr Bismoy Mondal</strong>, consultant neurosurgeon and medical author, with a team of fellow surgeons who have passed the MRCS.</p></div>
        <Link className="home-button home-navy" to="/tools/planner">Build my study plan</Link>
      </section>
      <section className="home-wrap home-faq" id="faq">
        <h2>Frequently asked questions</h2>
        <details><summary>What’s included with a free account?</summary><p>All published chapters, practice questions, mocks, revision packs and flashcards are free with a RoyalPrep account.</p></details>
        <details><summary>How do I start studying?</summary><p>Sign in with your email, then open the chapter library or start a question set from the Practice screen.</p></details>
        <details><summary>Is my progress saved?</summary><p>Your latest practice answers, saved questions, study plan and submitted mocks are saved to your student account.</p></details>
        <details><summary>Are mock exams available?</summary><p>Take the Daily Mock or choose chapters and a duration for your own timed mock.</p></details>
      </section>
      <section className="home-signup">
        <div className="home-wrap"><div><h2>Start preparing for MRCS Part A</h2><p>Read your first chapter or try a practice set.</p></div>
        <Link className="home-button home-primary" to={start}>{startLabel} <Icon icon={ArrowRight}/></Link></div>
      </section>
    </main>
    <footer className="home-footer"><div className="home-wrap home-footer-inner"><Brand/><nav aria-label="Footer">
      <Link to="/about">About</Link><Link to="/mrcs-part-b">Part B</Link><Link to="/blog">Exam guide</Link><Link to="/contact">Contact</Link><Link to="/faq">FAQ</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/refunds">Refunds</Link><Link to="/delivery">Delivery</Link>
      <button type="button" onClick={() => window.dispatchEvent(new Event(cookiePreferencesEvent))}>Cookie preferences</button>
    </nav></div></footer>
  </div>
}
