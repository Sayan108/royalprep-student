import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Provider } from 'react-redux'
import { RequireSession } from './guards/RequireSession'
import { studentRoutes } from './routes'
import { store } from './store'
import { Snackbar } from '../shared/ui/snackbar'
import { CookiePreferences } from '../widgets/cookie-preferences'
import '../shared/styles/style.css'
import '../shared/styles/screens.css'
import '../shared/styles/feedback.css'
import '../shared/styles/workspace.css'

createRoot(document.getElementById('root')!).render(<Provider store={store}><BrowserRouter><Routes>
  {studentRoutes}
  <Route path="*" element={<RequireSession><main><h1>Page not found</h1><a href="/">Go home</a></main></RequireSession>}/>
</Routes><CookiePreferences/><Snackbar/></BrowserRouter></Provider>)
