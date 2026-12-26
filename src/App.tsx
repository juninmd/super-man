import { useState, useCallback } from 'react';
import Hero from './components/Hero';
import SectionNav from './components/SectionNav';
import DailyStoic from './components/DailyStoic';
import Diagnosis from './components/Diagnosis';
import MementoMori from './components/MementoMori';
import Perspective from './components/Perspective';
import Readings from './components/Readings';
import Guide from './components/Guide';
import Tracker from './components/Tracker';
import FocusTimer from './components/FocusTimer';
import ToastContainer, { type Toast } from './components/Toast';

function App() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  return (
    <div className="app-container">
      <Hero />
      <SectionNav />
      <DailyStoic />
      <Diagnosis />
      <MementoMori />
      <Perspective />
      <Readings />
      <Guide />
      <Tracker addToast={addToast} />
      <FocusTimer addToast={addToast} />
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      <footer>
        <p style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-secondary)', fontSize: '0.8rem', opacity: 0.6 }}>
          &copy; {new Date().getFullYear()} Mqsculus Protocol. Pain is temporary, glory is eternal.
        </p>
      </footer>
    </div>
  );
}

export default App;
