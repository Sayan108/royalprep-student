import type { AttemptSummary } from './model/types'
import { api } from '../../shared/api'

export type ChapterPerformance = { chapter: string; questions: number; correct: number }

export function percentage(correct: number, total: number) {
  return total ? Math.round(correct / total * 100) : 0
}

export async function loadPerformance(signal: AbortSignal) {
  const [attempts, practice, mocks] = await Promise.all([
    api<AttemptSummary[]>('/student/attempts', { signal }, false, true),
    api<ChapterPerformance[]>('/student/practice-performance', { signal }, false, true),
    api<ChapterPerformance[]>('/student/attempt-analytics', { signal }, false, true),
  ])
  const byChapter = new Map<string, ChapterPerformance>()
  for (const item of [...practice, ...mocks]) {
    const previous = byChapter.get(item.chapter)
    byChapter.set(item.chapter, {
      chapter: item.chapter,
      questions: (previous?.questions ?? 0) + item.questions,
      correct: (previous?.correct ?? 0) + item.correct,
    })
  }
  const chapters = [...byChapter.values()].sort((a, b) => (
    percentage(a.correct, a.questions) - percentage(b.correct, b.questions) || a.chapter.localeCompare(b.chapter)
  ))
  const questions = chapters.reduce((sum, item) => sum + item.questions, 0)
  const correct = chapters.reduce((sum, item) => sum + item.correct, 0)
  return {
    activeMock: attempts.find(item => item.status === 'active'),
    completed: attempts.filter(item => item.status === 'submitted').sort((a, b) => (b.submittedAt ?? 0) - (a.submittedAt ?? 0)),
    chapters,
    questions,
    accuracy: percentage(correct, questions),
  }
}
