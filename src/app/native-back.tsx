import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export function nativeBackAction(pathname: string, canGoBack: boolean, historyIndex: unknown, signedIn: boolean) {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/' || path === '/app') return 'confirm-exit'
  if (canGoBack && typeof historyIndex === 'number' && historyIndex > 0) return 'back'
  return signedIn ? '/app' : '/'
}

export function NativeBackButton() {
  const navigate = useNavigate()

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return
    const listener = App.addListener('backButton', ({ canGoBack }) => {
      const action = nativeBackAction(window.location.pathname, canGoBack, window.history.state?.idx, Boolean(sessionStorage.getItem('rp-student')))
      if (action === 'confirm-exit') {
        if (window.confirm('Exit RoyalPrep?')) {
          void App.exitApp().catch(error => console.error('Unable to exit the app:', error))
        }
      } else if (action === 'back') {
        navigate(-1)
      } else {
        navigate(action, { replace: true })
      }
    })
    listener.catch(error => console.error('Unable to register Android back button:', error))
    return () => { void listener.then(handle => handle.remove()).catch(error => console.error('Unable to remove Android back button listener:', error)) }
  }, [navigate])

  return null
}
