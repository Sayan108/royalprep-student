import { api } from '../../shared/api'
export type StudyGoal = { done: number; target: number; streak: number; bySource: Record<string, number> }
export const studyActivityEvent = 'royalprep-study-activity'
export const loadStudyGoal = (signal?: AbortSignal) => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  return api<StudyGoal>('/student/goal?' + new URLSearchParams({ tz }), { signal }, false, true)
}
