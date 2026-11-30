type NavigationItem = { to: string; icon: string; label: string; end?: boolean }

export const studentNavigation: { label: string; items: NavigationItem[] }[] = [
  { label: '', items: [
    { to: '/app', icon: '🏠', label: 'Dashboard', end: true },
    { to: '/tools/planner', icon: '🗓️', label: 'Study plan' },
  ] },
  { label: 'Learn', items: [
    { to: '/app/chapters', icon: '📘', label: 'Chapters' },
    { to: '/app/videos', icon: '🎥', label: 'Masterclass videos' },
    { to: '/app/tutor', icon: '🤖', label: 'AI tutor' },
    { to: '/app/search', icon: '🔎', label: 'Search' },
    { to: '/app/resources', icon: '📚', label: 'Learning resources', end: true },
  ] },
  { label: 'Practice', items: [
    { to: '/app/practice', icon: '📝', label: 'Practice' },
    { to: '/app/daily-quiz', icon: '🎯', label: 'Daily quiz' },
    { to: '/app/mocks', icon: '⏱️', label: 'Mocks & Daily Mock' },
    { to: '/app/mocks/new', icon: '🧩', label: 'Create custom mock' },
    { to: '/app/mocks/grand', icon: '🏆', label: 'Grand Mock' },
    { to: '/app/results', icon: '📈', label: 'My performance' },
  ] },
  { label: 'Recalls', items: [
    { to: '/app/recalls', icon: '❓', label: 'Recalls' },
    { to: '/app/fawzia', icon: '⭐', label: 'Fawzia sheet' },
  ] },
  { label: 'Retain', items: [
    { to: '/app/revise', icon: '🔁', label: 'Revision Packs' },
    { to: '/app/flashcards', icon: '🃏', label: 'Flashcards' },
    { to: '/app/audio', icon: '🎧', label: 'RoyalPrep Radio' },
    { to: '/app/mistakes', icon: '🧠', label: 'My Mistakes' },
    { to: '/app/saved', icon: '🔖', label: 'Saved' },
    { to: '/app/lastweek', icon: '🏁', label: 'Last week & exam eve' },
  ] },
  { label: 'Me', items: [
    { to: '/app/profile', icon: '👤', label: 'Profile & privacy' },
    { to: '/app/billing', icon: '💳', label: 'Plan & billing' },
    { to: '/app/refer', icon: '🤝', label: 'Refer a friend' },
    { to: '/app/notifications', icon: '🔔', label: 'Inbox' },
    { to: '/tools', icon: '🧰', label: 'Study tools', end: true },
  ] },
]

export const studentTabs: NavigationItem[] = [
  { to: '/app', icon: '🏠', label: 'Home', end: true },
  { to: '/app/chapters', icon: '📘', label: 'Learn' },
  { to: '/app/practice', icon: '📝', label: 'Practice' },
  { to: '/app/revise', icon: '🧠', label: 'Retain' },
  { to: '/app/profile', icon: '👤', label: 'Me' },
]
