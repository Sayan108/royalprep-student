import {
  Bell, BookOpen, Bookmark, Bot, Brain, CalendarDays, ChartNoAxesCombined, CircleHelp,
  ClipboardPenLine, CreditCard, Flag, Handshake, Headphones, House, Layers, LibraryBig,
  Puzzle, Repeat, Search, Star, Target, Timer, Trophy, User, Video, Wrench, type LucideIcon,
} from 'lucide-react'

type NavigationItem = { to: string; icon: LucideIcon; label: string; end?: boolean }

export const studentNavigation: { label: string; items: NavigationItem[] }[] = [
  { label: '', items: [
    { to: '/app', icon: House, label: 'Dashboard', end: true },
    { to: '/tools/planner', icon: CalendarDays, label: 'Study plan' },
  ] },
  { label: 'Learn', items: [
    { to: '/app/chapters', icon: BookOpen, label: 'Chapters' },
    { to: '/app/videos', icon: Video, label: 'Masterclass videos' },
    { to: '/app/tutor', icon: Bot, label: 'AI tutor' },
    { to: '/app/search', icon: Search, label: 'Search' },
    { to: '/app/resources', icon: LibraryBig, label: 'Learning resources', end: true },
  ] },
  { label: 'Practice', items: [
    { to: '/app/practice', icon: ClipboardPenLine, label: 'Practice' },
    { to: '/app/daily-quiz', icon: Target, label: 'Daily quiz' },
    { to: '/app/mocks', icon: Timer, label: 'Mocks & Daily Mock' },
    { to: '/app/mocks/custom', icon: Puzzle, label: 'Create custom mock' },
    { to: '/app/mocks/grand', icon: Trophy, label: 'Grand Mock' },
    { to: '/app/results', icon: ChartNoAxesCombined, label: 'My performance' },
  ] },
  { label: 'Recalls', items: [
    { to: '/app/recalls', icon: CircleHelp, label: 'Recalls' },
    { to: '/app/fawzia', icon: Star, label: 'Fawzia sheet' },
  ] },
  { label: 'Retain', items: [
    { to: '/app/revise', icon: Repeat, label: 'Revision Packs' },
    { to: '/app/flashcards', icon: Layers, label: 'Flashcards' },
    { to: '/app/audio', icon: Headphones, label: 'RoyalPrep Radio' },
    { to: '/app/mistakes', icon: Brain, label: 'My Mistakes' },
    { to: '/app/saved', icon: Bookmark, label: 'Saved' },
    { to: '/app/lastweek', icon: Flag, label: 'Last week & exam eve' },
  ] },
  { label: 'Me', items: [
    { to: '/app/profile', icon: User, label: 'Profile & privacy' },
    { to: '/app/billing', icon: CreditCard, label: 'Plan & billing' },
    { to: '/app/refer', icon: Handshake, label: 'Refer a friend' },
    { to: '/app/notifications', icon: Bell, label: 'Inbox' },
    { to: '/tools', icon: Wrench, label: 'Study tools', end: true },
  ] },
]

export const studentTabs: NavigationItem[] = [
  { to: '/app', icon: House, label: 'Home', end: true },
  { to: '/app/chapters', icon: BookOpen, label: 'Learn' },
  { to: '/app/practice', icon: ClipboardPenLine, label: 'Practice' },
  { to: '/app/revise', icon: Brain, label: 'Retain' },
  { to: '/app/profile', icon: User, label: 'Me' },
]
