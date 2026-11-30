export const examSource = 'https://www.rcseng.ac.uk/education-and-exams/exams/search/intercollegiate-mrcs-part-a/'
export const sittings = [
  { date: '2027-01-13', applyBy: '2026-10-29' },
  { date: '2027-04-29', applyBy: '2027-02-25' },
  { date: '2027-09-01', applyBy: '2027-07-01' },
]
export const dateLabel = (date: string) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'))
export const countries = [
  ['IN', 'India'], ['GB', 'United Kingdom'], ['IE', 'Ireland'], ['AE', 'United Arab Emirates'], ['SA', 'Saudi Arabia'],
  ['PK', 'Pakistan'], ['BD', 'Bangladesh'], ['LK', 'Sri Lanka'], ['MY', 'Malaysia'], ['SG', 'Singapore'],
  ['EG', 'Egypt'], ['NG', 'Nigeria'], ['US', 'United States'],
]
