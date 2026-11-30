import type { PracticeQuestion } from '../../question/@x/attempt'

export type AttemptSummary = {
  id: string
  status: 'active' | 'submitted'
  createdAt: number
  deadline: number | null
  mode?: 'exam' | 'tutor'
  title?: string
  submittedAt: number | null
  count: number
  score: number | null
}

export type Attempt = {
  id: string
  version: number
  status: 'active' | 'submitted'
  createdAt: number
  deadline: number | null
  mode?: 'exam' | 'tutor'
  title?: string
  mockId?: string
  calculator?: boolean
  ranked?: boolean
  submittedAt: number | null
  serverTime: number
  questions: (PracticeQuestion & { correct?: number; explanation?: string })[]
  answers: Record<string, number>
  flags: string[]
  score?: number
}
