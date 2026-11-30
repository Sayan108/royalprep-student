import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../shared/api'
import { ErrorMessage } from '../../shared/ui/error-message/index'
import {
  loadStudentInbox,
  notificationsChangedEvent,
  type InboxItem,
} from '../../shared/notifications/index'
import { ScreenLayout } from '../../widgets/screen-layout/index'

type NotificationFilter = 'all' | 'unread' | 'read'

export function Notifications() {
  const [notifications, setNotifications] = useState<InboxItem[]>([])
  const [filter, setFilter] = useState<NotificationFilter>('all')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadNotifications = useCallback(async (signal?: AbortSignal) => {
    try {
      setNotifications(await loadStudentInbox(signal))
      setError('')
    } catch (caught) {
      if (!signal?.aborted) setError((caught as Error).message)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const load = () => void loadNotifications(controller.signal)
    load()
    window.addEventListener(notificationsChangedEvent, load)
    return () => {
      controller.abort()
      window.removeEventListener(notificationsChangedEvent, load)
    }
  }, [loadNotifications])

  const unreadCount = notifications.filter(notification => !notification.read).length
  const visibleNotifications = useMemo(() => notifications.filter(notification =>
    filter === 'all' || (filter === 'unread' ? !notification.read : notification.read)
  ), [filter, notifications])

  async function updateReadState(notification?: InboxItem) {
    setBusy(true); setError('')
    try {
      if (notification) await api('/student/notifications/' + notification.id, { method: 'PUT', body: JSON.stringify({ read: !notification.read }) }, false, true)
      else await api('/student/notifications/read', { method: 'POST' }, false, true)
      window.dispatchEvent(new Event(notificationsChangedEvent))
    } catch (caught) {
      setError((caught as Error).message)
    } finally { setBusy(false) }
  }

  return <ScreenLayout>
    <p className="screen-kicker">YOUR UPDATES</p>
    <div className="notification-heading">
      <div><h1>Inbox &amp; help</h1><p>{unreadCount ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}` : 'You’re all caught up.'}</p></div>
      <button className="outline-button" type="button" onClick={() => void updateReadState()} disabled={!unreadCount || busy}>Mark all as read</button>
    </div>
    <ErrorMessage text={error}/>
    <div className="notification-filters" aria-label="Filter notifications">
      {(['all', 'unread', 'read'] as const).map(value =>
        <button key={value} className={filter === value ? 'notification-filter active' : 'notification-filter'} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
          {value === 'all' ? 'All' : value === 'unread' ? `Unread${unreadCount ? ` (${unreadCount})` : ''}` : 'Read'}
        </button>
      )}
    </div>
    {visibleNotifications.length ? <ul className="notification-list">
      {visibleNotifications.map(item => <li className={'screen-card notification-item' + (item.read ? ' notification-read' : ' notification-unread')} key={item.id}>
        <div className="notification-copy">
          <div className="notification-title"><h2>{item.title}</h2><span className="notification-state">{item.read ? 'Read' : 'Unread'}</span></div>
          <p>{item.body}</p>
          <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString()}</time>
        </div>
        <button className="outline-button" type="button" disabled={busy} onClick={() => void updateReadState(item)}>{item.read ? 'Mark as unread' : 'Mark as read'}</button>
      </li>)}
    </ul> : <section className="screen-card notification-empty"><h2>{filter === 'unread' ? 'No unread notifications' : filter === 'read' ? 'No read notifications' : 'No notifications yet'}</h2><p>Updates sent to your student account will appear here.</p></section>}
    <section className="screen-card workspace-section"><h2>Need help?</h2><div className="workspace-actions"><Link className="outline-button" to="/faq">Read the FAQ</Link><Link className="outline-button" to="/contact">Contact support</Link></div></section>
  </ScreenLayout>
}
