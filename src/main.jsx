import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider } from './store.jsx'
import Landing from './pages/Landing.jsx'
import Apply from './pages/Apply.jsx'
import Done from './pages/Done.jsx'
import Status from './pages/Status.jsx'
import Admin from './admin/Admin.jsx'
import Ambassador from './admin/Ambassador.jsx'
import './styles.css'
import { api } from './api.js'
import { setQuiz } from './data.js'

// load the editable quiz from the server first; if the API is down the built-in questions are used
const ready = Promise.race([api('/config').then(c => setQuiz(c.quiz)).catch(() => {}), new Promise(r => setTimeout(r, 2500))])

ready.then(() => createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/apply/:step" element={<Apply />} />
          <Route path="/done" element={<Done />} />
          <Route path="/status" element={<Status />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/ambassador" element={<Ambassador />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AppProvider>
  </StrictMode>,
))
