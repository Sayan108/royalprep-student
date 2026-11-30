import { ArrowRight, BookOpen, Brain, ClipboardPenLine, Puzzle, Timer, Trophy } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorMessage } from '../../shared/ui/error-message'
import { ScreenLayout } from '../../widgets/screen-layout'
import { chapterNotesEnabled } from '../../shared/config'
import type { StoredStudyPlan } from '../../entities/study-plan'
import type { ChapterSummary } from '../../entities/chapter'
import { loadPerformance } from '../../entities/attempt/performance'
import { api } from '../../shared/api'
import { studentProfile, type StudentProfileData } from '../../entities/student'
import { loadStudyGoal, type StudyGoal } from '../../entities/student/goal'

export function Dashboard() {
  const [stored, setStored] = useState<StoredStudyPlan>()
  const [stats, setStats] = useState<Awaited<ReturnType<typeof loadPerformance>>>()
  const [dueCards, setDueCards] = useState<number>()
  const [mistakes, setMistakes] = useState<number>()
  const [recentChapter, setRecentChapter] = useState<ChapterSummary>()
  const [errors, setErrors] = useState<string[]>([])
  const [profile, setProfile] = useState<StudentProfileData>()
  const [goal, setGoal] = useState<StudyGoal>()

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    function unavailable(label: string) {
      if (!controller.signal.aborted) setErrors(current => [...current, label])
    }
    api<StoredStudyPlan>('/student/study-plan', options, false, true)
      .then(setStored).catch(() => unavailable('study plan'))
    studentProfile(options.signal).then(setProfile).catch(() => unavailable('profile'))
    loadStudyGoal(options.signal).then(setGoal).catch(() => unavailable('daily goal'))
    loadPerformance(options.signal).then(setStats).catch(() => unavailable('performance'))
    api<{ cards: { dueAt: number }[]; serverTime: number }>('/student/flashcards', options, false, true)
      .then(result => setDueCards(result.cards.filter(card => card.dueAt <= result.serverTime).length))
      .catch(() => unavailable('flashcards'))
    api<{ questionId: string }[]>('/student/mistakes', options, false, true)
      .then(items => setMistakes(items.length)).catch(() => unavailable('mistakes'))
    if (chapterNotesEnabled) {
      api<ChapterSummary[]>('/student/chapters', options, false, true)
        .then(chapters => setRecentChapter(chapters.filter(chapter => chapter.lastReadAt)
          .sort((a, b) => (b.lastReadAt ?? '').localeCompare(a.lastReadAt ?? ''))[0]))
        .catch(() => unavailable('reading progress'))
    }
    return () => controller.abort()
  }, [])

  const plan = stored?.plan
  const next = plan?.tasks.filter(task => !task.done).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 3) ?? []
  const latest = stats?.completed[0]
  const targetDate = plan?.targetDate ?? profile?.examDate
  const date = targetDate ? new Date(targetDate + 'T00:00:00Z') : undefined
  const dateLabel = date && new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(date)
  const metrics = [
    { label: 'Questions studied', value: stats?.questions.toLocaleString(), tone: 'practice', to: '/app/results' },
    { label: 'Overall accuracy', value: stats && `${stats.accuracy}%`, tone: 'retain', to: '/app/results' },
    { label: 'My Mistakes', value: mistakes, tone: 'learn', to: '/app/mistakes' },
    { label: 'Personal cards due', value: dueCards, tone: 'plan', to: '/app/flashcards' },
  ]

  return <ScreenLayout>
    <div className="workspace-heading">
      <h1>Dashboard</h1>
      <p>{profile?.name ? `Hello, ${profile.name}. ` : ''}{dateLabel ? <>Your exam target is <strong>{dateLabel}</strong>.</> : 'Build your MRCS Part A study routine.'}</p>
    </div>
    {errors.length > 0 && <ErrorMessage text={`Some information could not be loaded (${errors.join(', ')}).`}/>}
    {stored && !plan && <div className="workspace-banner">
      <div><strong>Set your exam target</strong><p>Build a study plan around your exam date and weekly availability.</p></div>
      <Link className="outline-button" to="/tools/planner">Set up my plan</Link>
    </div>}
    <section className="workspace-section workspace-grid workspace-metrics" aria-label="Study progress">
      {metrics.map(metric => <Link className={`screen-card workspace-tile workspace-metric tile-${metric.tone}`} key={metric.label} to={metric.to}>
        <p>{metric.label}</p><strong className="workspace-value">{metric.value ?? '—'}</strong>
      </Link>)}
    </section>
    <section className="workspace-section workspace-grid workspace-grid-two" aria-label="Mock exams">
      <div className="screen-card tile-practice"><h2><Icon icon={Timer}/> Daily Mock</h2><p>Take today’s challenge and compare your score.</p><Link className="gold-button" to="/app/daily-mock">Open Daily Mock</Link></div>
      <div className="screen-card tile-plan"><h2><Icon icon={Puzzle}/> Custom mock</h2><p>Choose your chapters and sit a timed exam.</p><Link className="screen-button" to="/app/mocks/new">Create custom mock</Link></div>
      <div className="screen-card tile-retain"><h2><Icon icon={Trophy}/> Grand Mock</h2><p>Take a full ranked Paper 1 every Sunday.</p><Link className="outline-button" to="/app/mocks/grand">Open Grand Mock</Link></div>
      {goal && <div className="screen-card tile-learn"><h2>Daily study goal</h2><p>{goal.done}/{goal.target} questions · {goal.streak} day streak</p><progress className="workspace-progress" aria-label="Questions completed today" value={Math.min(goal.done, goal.target)} max={goal.target}/></div>}
    </section>
    <section className="workspace-section">
      <h2>Today’s study</h2>
      <div className="workspace-grid workspace-grid-three">
        {chapterNotesEnabled && <Link className="screen-card workspace-tile tile-learn" to={recentChapter ? '/app/chapters/' + recentChapter.id : '/app/chapters'}><strong><Icon icon={BookOpen}/> {recentChapter ? 'Continue reading' : 'Read a chapter'}</strong><p>{recentChapter?.title ?? 'Browse the chapter library'}</p></Link>}
        <Link className="screen-card workspace-tile tile-practice" to="/app/practice"><strong><Icon icon={ClipboardPenLine}/> Practise questions</strong><p>Choose a chapter or start mixed practice</p></Link>
        <Link className="screen-card workspace-tile tile-retain" to="/app/mistakes"><strong><Icon icon={Brain}/> Retest your mistakes</strong><p>{mistakes === undefined ? 'Review questions you missed' : `${mistakes} to review`}</p></Link>
      </div>
    </section>
    {plan && <section className="screen-card workspace-section">
      <div className="workspace-row"><h2>Upcoming study tasks</h2><Link to="/tools/planner">Open my plan <Icon icon={ArrowRight}/></Link></div>
      <p>{plan.tasks.filter(task => task.done).length} of {plan.tasks.length} tasks completed.</p>
      {next.length > 0 && <ul>{next.map(task => <li key={task.id}>{task.title} · <time dateTime={task.dueDate}>{task.dueDate}</time></li>)}</ul>}
    </section>}
    {(stats?.activeMock || latest) && <section className="screen-card workspace-section workspace-row">
      {stats?.activeMock && <Link className="gold-button" to={`/app/attempts/${stats.activeMock.id}`}>Resume mock</Link>}
      {latest && <Link className="outline-button" to={`/app/attempts/${latest.id}/review`}>Review latest result · {latest.score}/{latest.count}</Link>}
    </section>}
  </ScreenLayout>
}
