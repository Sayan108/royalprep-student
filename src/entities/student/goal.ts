import { api } from '../../shared/api'
export type StudyGoal = { done: number; target: number; streak: number }
export const studyActivityEvent = 'royalprep-study-activity'
export const loadStudyGoal = (signal?: AbortSignal) => api<StudyGoal>('/student/goal', { signal }, false, true)
