import { Component, type ReactNode } from 'react';
import { clearAppData } from '../lib/storage';

const clearAndReload = () => {
  if (!confirm('Erase your streak, today\'s habits, evening reviews, focus sessions and birthdate from this browser?')) return;
  clearAppData();
  location.reload();
};

/** Without it, one error while rendering leaves a black page with no way out. */
class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main role="alert" className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="text-3xl md:text-4xl font-bold uppercase font-heading">The obstacle is the way</h1>
        <p className="text-text-secondary max-w-md">
          Something broke on this page. Reload it first. If it happens again, the data saved in this browser may be damaged.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <button type="button" onClick={() => location.reload()} className="px-6 py-3 rounded-lg bg-primary text-black font-bold hover:bg-yellow-400 transition-colors">
            Reload
          </button>
          <button type="button" onClick={clearAndReload} className="px-6 py-3 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 font-medium hover:bg-red-500/20 transition-colors">
            Clear saved data and reload
          </button>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
