import { Bell } from 'lucide-react'
import { Icon } from '../../shared/ui/icon'
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import brandMark from '../../shared/assets/royalprep-logo-256.png'
import { apiOrigin, chapterNotesEnabled } from '../../shared/config/index'
import { api } from '../../shared/api'
import { loadStudentInbox, notificationsChangedEvent } from '../../shared/notifications/index'
import { loadStudyGoal, studyActivityEvent, type StudyGoal } from '../../entities/student/goal'
import { SnackbarMessage } from '../../shared/ui/snackbar'
import { ErrorMessage } from '../../shared/ui/error-message'
import { studentNavigation, studentTabs } from './navigation'

export function ScreenLayout({ children, admin = false, navigation = true }: { children: ReactNode; admin?: boolean; navigation?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [notification, setNotification] = useState<{ message: string; sequence: number }>()
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [goal, setGoal] = useState<StudyGoal>()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const menuButton = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  const signedIn = !admin && Boolean(sessionStorage.getItem('rp-student'))
  const studentWorkspace = navigation && signedIn
  useEffect(() => setMenuOpen(false), [location.key])
  useEffect(() => {
    if (!signedIn) return
    const controller = new AbortController()
    const updateUnreadCount = () => void loadStudentInbox(controller.signal).then(items => setUnreadNotifications(items.filter(item => !item.read).length)).catch(() => {})
    updateUnreadCount()
    window.addEventListener(notificationsChangedEvent, updateUnreadCount)
    return () => {
      controller.abort()
      window.removeEventListener(notificationsChangedEvent, updateUnreadCount)
    }
  }, [signedIn])
  useEffect(() => {
    if (!studentWorkspace) return
    const controller = new AbortController()
    const update = () => void loadStudyGoal(controller.signal).then(setGoal).catch(() => {})
    update()
    window.addEventListener(studyActivityEvent, update)
    return () => { controller.abort(); window.removeEventListener(studyActivityEvent, update) }
  }, [studentWorkspace])
  useEffect(() => {
    if (/^#lesson-\d+$/.test(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [location.hash])
  useEffect(() => {
    if (!signedIn) return
    const token = sessionStorage.getItem('rp-student')
    if (!token || typeof WebSocket === 'undefined') return
    const origin = (apiOrigin || window.location.origin).replace(/^http/, 'ws')
    const socket = new WebSocket(origin + '/ws?token=' + encodeURIComponent(token))
    socket.onmessage = event => {
      let message: { type?: string; notification?: { title: string; body: string } }
      try {
        message = JSON.parse(event.data) as typeof message
      } catch {
        return
      }
      if (message.type === 'notification' && message.notification) {
        const notificationMessage = message.notification.title + ': ' + message.notification.body
        setNotification(current => ({ message: notificationMessage, sequence: (current?.sequence ?? 0) + 1 }))
        window.dispatchEvent(new Event(notificationsChangedEvent))
      }
    }
    return () => socket.close()
  }, [signedIn])

  async function signOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      await api('/auth/logout', { method: 'POST' }, false, true)
      sessionStorage.removeItem('rp-student')
      sessionStorage.removeItem('rp-student-email')
      navigate('/', { replace: true })
    } catch (error) {
      setSignOutError(error instanceof Error ? error.message : 'Unable to sign out.')
    } finally {
      setSigningOut(false)
    }
  }

  const showSidebar = navigation && (admin || signedIn)
  return <div className={'screen-layout' + (admin ? ' screen-admin' : '') + (studentWorkspace ? ' student-workspace' : '')}>
    <a className="skip-to-content" href="#screen-content">Skip to content</a>
    <header className="screen-header">
      <Link to={admin ? '/admin' : '/'} className="screen-brand"><img className="brand-mark" src={brandMark} alt=""/><span>Royal<span>Prep</span></span></Link>
      <div className="screen-header-actions">
        {studentWorkspace && goal && <Link className="header-goal" to="/app" aria-label={`Daily goal: ${goal.done} of ${goal.target} questions`}>
          <span>Daily goal</span><progress value={Math.min(goal.done, goal.target)} max={goal.target} aria-label="Daily goal progress"/><strong>{goal.done}/{goal.target}</strong>
        </Link>}
        <span className="header-badge">{admin ? 'Admin' : 'MRCS Part A'}</span>
        {!admin && navigation && !signedIn && <Link className="screen-public-sign-in" to="/sign-in">Log in</Link>}
        {studentWorkspace && <Link className="screen-inbox-link" to="/app/notifications" aria-label={unreadNotifications ? `Inbox, ${unreadNotifications} unread` : 'Inbox'}>
          <Icon icon={Bell} size={18}/>{unreadNotifications > 0 && <span className="notification-count" aria-hidden="true">{unreadNotifications}</span>}
        </Link>}
        {showSidebar && <button ref={menuButton} className="screen-menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="screen-navigation" onClick={() => setMenuOpen(value => !value)}>{menuOpen ? 'Close' : 'Menu'}</button>}
      </div>
    </header>
    <div className={'screen-body' + (showSidebar ? '' : ' screen-body-no-sidebar')}>
      {showSidebar && <nav id="screen-navigation" aria-label={admin ? 'Admin navigation' : 'Student navigation'} className={'screen-sidebar' + (menuOpen ? ' screen-sidebar-open' : '')} onKeyDown={event => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false)
          menuButton.current?.focus()
        }
      }}>
        {admin ? <><p className="sidebar-label">ADMIN</p><NavLink to="/admin/dashboard">Dashboard</NavLink><NavLink to="/admin/questions">Question bank</NavLink><NavLink to="/admin/content/hero">Homepage hero</NavLink>{chapterNotesEnabled && <NavLink to="/admin/content/chapters">Chapter notes</NavLink>}<NavLink to="/admin/communications">Reports</NavLink></> : <>
          {studentNavigation.map(group => <div key={group.label}>
            {group.label && <p className="sidebar-label">{group.label}</p>}
            {group.items.map(item => <NavLink to={item.to} key={item.to} end={item.end}
              className={item.to === '/app/practice' && location.pathname === '/practice' ? 'active' : undefined}>
              <Icon icon={item.icon} size={18}/>{item.label}
            </NavLink>)}
          </div>)}
          <button className="outline-button sidebar-sign-out" type="button" onClick={() => void signOut()} disabled={signingOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
          <ErrorMessage text={signOutError}/>
        </>}
      </nav>}
      <main className="screen-content" id="screen-content" tabIndex={-1}>{notification && <SnackbarMessage key={notification.sequence} message={notification.message} duration={5000} />}{children}</main>
    </div>
    {studentWorkspace && <nav className="student-tabbar" aria-label="Quick navigation">
      {studentTabs.map(item => <NavLink to={item.to} key={item.to} end={item.end}
        className={item.to === '/app/practice' && location.pathname === '/practice' ? 'active' : undefined}>
        <Icon icon={item.icon} size={20}/>{item.label}
      </NavLink>)}
    </nav>}
  </div>
}
