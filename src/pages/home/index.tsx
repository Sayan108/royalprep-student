import { ArrowRight, BookOpen, Brain, ClipboardPenLine, Star, Trophy } from 'lucide-react'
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
import '../../shared/styles/home.css'

type Chapter = { name: string; questionCount: number }
const defaultHero: HeroContent = {
  eyebrow: 'Learn · Practice · Retain',
  headline: 'From Doctor to',
  highlight: 'Royal College Surgeon',
  description: 'Prepare for MRCS Part A with chapter notes, explained questions and timed mock exams. Study between shifts and keep track of your progress.',
  primaryLabel: 'Start free',
  primaryPath: '/signup',
  secondaryLabel: 'See plans',
  secondaryPath: '/pricing',
}
const pillars = [
  { title: 'Learn', icon: BookOpen, tone: 'learn', text: 'Read the chapter notes and build a study plan around your target date.', label: 'Browse chapters', route: '/app/chapters' },
  { title: 'Practice', icon: ClipboardPenLine, tone: 'practice', text: 'Answer single-best-answer questions, take the daily quiz or build a timed mock.', label: 'Open practice', route: '/app/practice' },
  { title: 'Retain', icon: Brain, tone: 'retain', text: 'Use Revision Packs, flashcards and My Mistakes to revisit what you’ve studied.', label: 'Explore revision', route: '/app/revise' },
]

function Brand() {
  return <Link className="home-brand" to="/" aria-label="RoyalPrep home"><img src={logo} alt=""/><span>Royal<span>Prep</span></span></Link>
}

export function Home() {
  const [chapters, setChapters] = useState<Chapter[]>()
  const [hero, setHero] = useState<HeroContent>(defaultHero)
  const [activePillar, setActivePillar] = useState(0)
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
    api<Chapter[]>('/public/chapters', { signal: controller.signal }).then(setChapters).catch(() => {
      if (!controller.signal.aborted) setCatalogError(true)
    })
    return () => controller.abort()
  }, [request])
  useEffect(() => {
    const controller = new AbortController()
    api<GrandSchedule>('/public/grand-mock', { signal: controller.signal }).then(setGrand).catch(() => {})
    return () => controller.abort()
  }, [])

  const pillar = pillars[activePillar]
  const questionCount = chapters?.reduce((sum, chapter) => sum + chapter.questionCount, 0)
  const signedIn = Boolean(sessionStorage.getItem('rp-student'))
  const nextExam = sittings.find(item => Date.parse(item.applyBy + 'T23:59:59Z') >= Date.now())
  return <div className="home">
    <header className="home-top">
      <div className="home-wrap home-top-inner">
        <Brand/>
        <nav className="home-desktop-nav" aria-label="Main navigation"><Link to="/mrcs-part-a">Courses</Link><Link to="/mrcs-exam-dates">Exam dates</Link><Link to="/free">Free tools</Link><Link to="/pricing">Pricing</Link>{!signedIn && <Link to="/login">Log in</Link>}</nav>
        <div className="home-top-actions">
          <Link className="home-button home-primary" to={signedIn ? '/app' : '/signup'}>{signedIn ? 'Dashboard' : 'Start free'}</Link>
          <details className="home-mobile-nav">
            <summary>Menu</summary>
            <nav aria-label="Main navigation"><Link to="/mrcs-part-a">Courses</Link><Link to="/mrcs-exam-dates">Exam dates</Link><Link to="/free">Free tools</Link><Link to="/pricing">Pricing</Link><Link to={signedIn ? '/app/profile' : '/login'}>{signedIn ? 'My profile' : 'Log in'}</Link></nav>
          </details>
        </div>
      </div>
    </header>
    <main>
      <HomeHero content={hero}>
        <div className="home-course">
          <strong>MRCS Part A</strong>
          {chapters && <dl aria-label="Published practice catalog">
            <div><dt>Practice questions</dt><dd>{questionCount?.toLocaleString()}</dd></div>
            <div><dt>Chapters with questions</dt><dd>{chapters.length.toLocaleString()}</dd></div>
          </dl>}
          <a className="home-text-link" href="#chapters">Explore the course <Icon icon={ArrowRight}/></a>
          {nextExam && <Link className="home-text-link" to="/mrcs-exam-dates">Next open sitting · {dateLabel(nextExam.date)}</Link>}
        </div>
      </HomeHero>
      <section className="home-wrap home-section">
        <div className="home-feature">
          <span className="home-feature-icon" aria-hidden="true"><Icon icon={Star} size={26}/></span>
          <div><h2>Fawzia sheet &amp; exam recalls</h2><p>Revisit concepts from the Fawzia sheet and previous exam sittings with explained questions.</p></div>
          <Link className="home-button home-primary" to="/app/recalls">Explore recalls <Icon icon={ArrowRight}/></Link>
        </div>
      </section>
      <div className="home-wrap home-section"><FreeQuestion/></div>
      <section className="home-wrap home-section">
        <div className="home-feature">
          <span className="home-feature-icon" aria-hidden="true"><Icon icon={Trophy} size={26}/></span>
          <div><h2>Global MRCS Grand Mock</h2><p>A free, full-length Paper 1 with a live leaderboard and personal percentile every Sunday.</p>
            {grand && <p>{grand.serverTime < grand.closesAt ? 'This week’s mock is open.' : `Next mock · ${new Date(grand.nextOpensAt).toLocaleDateString('en-GB')}`}</p>}
          </div>
          <Link className="home-button home-primary" to="/app/mocks/grand">See Grand Mock <Icon icon={ArrowRight}/></Link>
        </div>
      </section>
      <section className="home-wrap home-section home-pillars" id="study">
        <h2>Everything you need, in three steps</h2>
        <div className="home-pillar-switch" role="group" aria-label="Study steps">
          {pillars.map((item, index) => <button key={item.title} aria-pressed={activePillar === index} type="button" onClick={() => setActivePillar(index)}><Icon icon={item.icon}/> {item.title}</button>)}
        </div>
        <div className={`home-pillar-panel home-${pillar.tone}`}>
          <div><h3>{pillar.title}</h3><p>{pillar.text}</p></div>
          <Link className="home-button home-navy" to={pillar.route}>{pillar.label} <Icon icon={ArrowRight}/></Link>
        </div>
      </section>
      <section className="home-radio">
        <div className="home-wrap home-radio-inner">
          <div><h2>RoyalPrep Radio</h2><p>Listen to a story-style revision episode on your commute or between shifts.</p></div>
          <RadioPlayer/>
        </div>
      </section>
      <section className="home-wrap home-section home-about">
        <img src={founder} alt="Dr Bismoy Mondal" width="112" height="112" loading="lazy"/>
        <div><h2>Written by surgeons, for surgeons</h2><p>RoyalPrep is led by <strong>Dr Bismoy Mondal</strong>, consultant neurosurgeon and medical author, with a team of fellow surgeons who have passed the MRCS.</p></div>
        <Link className="home-button home-navy" to="/tools/planner">Build my study plan</Link>
      </section>
      <section className="home-catalog" id="chapters">
        <div className="home-wrap home-section">
          <h2>Browse the chapters</h2>
          {catalogError ? <p>Chapter counts are currently unavailable. <button className="outline-button" type="button" onClick={() => { setCatalogError(false); setRequest(value => value + 1) }}>Try again</button></p> :
            chapters && (chapters.length > 0 ? <div className="home-chapter-grid">{chapters.slice(0, 8).map(chapter => <Link className="home-chapter-card" to={`/practice?chapter=${encodeURIComponent(chapter.name)}`} key={chapter.name}><strong>{chapter.name}</strong><small>{chapter.questionCount} questions</small></Link>)}</div> : <p>Chapter listings will appear here as they are published.</p>)}
          <Link className="home-button home-navy" to="/mrcs-part-a">Open chapter catalog <Icon icon={ArrowRight}/></Link>
        </div>
      </section>
      <section className="home-wrap home-faq" id="faq">
        <h2>Frequently asked questions</h2>
        <details><summary>How do I start studying?</summary><p>Sign in with your email, then open the chapter library or start a question set from the Practice screen.</p></details>
        <details><summary>Is my progress saved?</summary><p>Your latest practice answers, saved questions, study plan and submitted mocks are saved to your student account.</p></details>
        <details><summary>Are mock exams available?</summary><p>Take the Daily Mock or choose chapters and a duration for your own timed mock.</p></details>
      </section>
    </main>
    <footer className="home-footer"><div className="home-wrap home-footer-inner"><Brand/><nav aria-label="Footer">
      <Link to="/about">About</Link><Link to="/mrcs-part-b">Part B</Link><Link to="/blog">Exam guide</Link><Link to="/contact">Contact</Link><Link to="/faq">FAQ</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/refunds">Refunds</Link><Link to="/delivery">Delivery</Link>
      <button type="button" onClick={() => window.dispatchEvent(new Event(cookiePreferencesEvent))}>Cookie preferences</button>
    </nav></div></footer>
  </div>
}
