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

createRoot(document.getElementById('root')).render(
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
)
