import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import { ensureStorage } from './lib/storage'
import './index.css'

const isSaving = ensureStorage()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      {!isSaving && (
        <p role="status" className="bg-primary text-black text-sm font-medium text-center px-6 py-3">
          This browser is not saving your progress (site data blocked or storage full). What you mark is lost when you close the page.
        </p>
      )}
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)
