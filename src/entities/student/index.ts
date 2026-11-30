import { api } from '../../shared/api'

export type StudentProfileData = {
  email: string; name: string; country: string; nickname: string; examDate: string | null
  showRealName: boolean; marketingOptIn: boolean; checklist: number[]; planId: string; planExpiresAt: string | null
}
export const studentProfile = (signal?: AbortSignal) => api<StudentProfileData>('/student/profile', { signal }, false, true)
export const updateStudentProfile = (patch: Partial<Omit<StudentProfileData, 'email' | 'planId' | 'planExpiresAt'>>) =>
  api<StudentProfileData>('/student/profile', { method: 'PATCH', body: JSON.stringify(patch) }, false, true)
