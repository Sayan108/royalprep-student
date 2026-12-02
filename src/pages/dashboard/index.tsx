import { Activity, ArrowRight, BookOpen, Brain, ClipboardPenLine, CircleCheck, ListChecks } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '../../shared/ui/icon'
import { ErrorMessage } from '../../shared/ui/error-message'
import { ScreenLayout } from '../../widgets/screen-layout'
import { CustomMockCard, DailyMockCard, GrandMockCard } from '../../widgets/mock-cards'
import { chapterNotesEnabled } from '../../shared/config'
import { dateLabel } from '../../shared/config/exams'
import type { StoredStudyPlan } from '../../entities/study-plan'
import type { ChapterSummary } from '../../entities/chapter'
import { loadPerformance, percentage } from '../../entities/attempt/performance'
import { api } from '../../shared/api'
import { studentProfile, type StudentProfileData } from '../../entities/student'
import { DashboardProgress } from './progress'
import './dashboard.css'

export function Dashboard() {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof loadPerformance>>>()
  const [mistakes, setMistakes] = useState<number>()
  const [recentChapter, setRecentChapter] = useState<ChapterSummary>()
  const [errors, setErrors] = useState<string[]>([])
  const [profile, setProfile] = useState<StudentProfileData>()
  const [studyPlan, setStudyPlan] = useState<StoredStudyPlan>()

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    function unavailable(label: string) {
      if (!controller.signal.aborted) setErrors(current => [...current, label])
    }
    api<StoredStudyPlan>('/student/study-plan', options, false, true).then(setStudyPlan).catch(() => unavailable('study plan'))
    studentProfile(options.signal).then(setProfile).catch(() => unavailable('profile'))
    loadPerformance(options.signal).then(setStats).catch(() => unavailable('performance'))
    api<{ questionId: string }[]>('/student/mistakes', options, false, true)
      .then(items => setMistakes(items.length)).catch(() => unavailable('mistakes'))
    if (chapterNotesEnabled) {
      api<ChapterSummary[]>('/student/chapters', options, false, true)
        .then(chapters => setRecentChapter(chapters.filter(chapter => chapter.lastReadAt && chapter.canRead !== false)
          .sort((a, b) => (b.lastReadAt ?? '').localeCompare(a.lastReadAt ?? ''))[0]))
        .catch(() => unavailable('reading progress'))
    }
    return () => controller.abort()
  }, [])

  const target = studyPlan?.plan?.targetDate ?? profile?.examDate
  const today = new Date()
  const calendarToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const days = target ? Math.max(0, Math.round((Date.parse(target) - calendarToday) / 86_400_000)) : undefined
  const latest = stats?.activeMock ?? stats?.completed[0]
  const metrics = [
    { label: 'Questions done', value: stats?.questions.toLocaleString(), tone: 'practice', to: '/app/results', icon: ListChecks },
    { label: 'Average score', value: stats && `${stats.accuracy}%`, tone: 'retain', to: '/app/results', icon: Activity },
    { label: 'My Mistakes', value: mistakes, tone: 'learn', to: '/app/mistakes', icon: Brain },
    { label: 'Study access', value: 'Free', tone: 'plan', to: '/pricing', icon: CircleCheck },
  ]

  return <ScreenLayout>
    <div className="student-dashboard">
      <header className="dashboard-heading">
        <h1>{profile?.name ? `Hello, ${profile.name}` : 'Dashboard'}</h1>
        <p>{target ? <>Exam target <strong>{dateLabel(target)}</strong> · <strong>{days} {days === 1 ? 'day' : 'days'} to go</strong></>
          : <Link to="/tools/planner">Set your exam date <Icon icon={ArrowRight}/></Link>}</p>
      </header>
      {errors.length > 0 && <ErrorMessage text={`Some information could not be loaded (${errors.join(', ')}).`}/>}
      <section className="dashboard-metrics" aria-label="Study progress">
        {metrics.map(metric => <Link className={`screen-card workspace-tile tile-${metric.tone}`} key={metric.label} to={metric.to}>
          <Icon icon={metric.icon} size={20}/>
          <span><small>{metric.label}</small><strong className="workspace-value">{metric.value ?? '—'}</strong></span>
        </Link>)}
      </section>
      <section className="dashboard-mocks mock-cards-row" aria-label="Mock exams">
        <DailyMockCard/><CustomMockCard/><GrandMockCard/>
      </section>
      <section className="dashboard-tasks" aria-labelledby="dashboard-tasks-title">
        <h2 id="dashboard-tasks-title">Today’s tasks</h2>
        <div className="dashboard-task-list">
          {chapterNotesEnabled && <Link className="screen-card workspace-tile tile-learn" to={recentChapter ? '/app/chapters/' + recentChapter.id : '/app/chapters'}>
            <Icon icon={BookOpen} size={20}/><span><strong>Read</strong><small>{recentChapter?.title ?? 'Choose a chapter to read'}</small></span><Icon icon={ArrowRight}/>
          </Link>}
          <Link className="screen-card workspace-tile tile-practice" to="/practice?count=20&mix=1">
            <Icon icon={ClipboardPenLine} size={20}/><span><strong>Practise 20 questions</strong><small>Start a mixed practice set</small></span><Icon icon={ArrowRight}/>
          </Link>
          <Link className="screen-card workspace-tile tile-retain" to="/app/mistakes">
            <Icon icon={Brain} size={20}/><span><strong>Retest your mistakes</strong><small>{mistakes === undefined ? 'Review questions you missed' : `${mistakes} waiting`}</small></span><Icon icon={ArrowRight}/>
          </Link>
        </div>
      </section>
      {stats && <DashboardProgress stats={stats}/>}
      {latest && <Link className="screen-card workspace-tile dashboard-activity" to={`/app/attempts/${latest.id}${latest.status === 'submitted' ? '/review' : ''}`}>
          <Icon icon={Activity} size={20}/>
          <span><strong>{latest.status === 'active' ? 'Continue your mock' : 'Latest result'}</strong>
            <small>{latest.title ?? 'Mock exam'} · {latest.status === 'active' ? 'In progress' : `${percentage(latest.score ?? 0, latest.count)}%`}</small>
          </span><Icon icon={ArrowRight}/>
        </Link>}
    </div>
  </ScreenLayout>
}
