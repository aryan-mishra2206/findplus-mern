import { Component } from 'react';

/** Last line of defence: a crash in any component shows this page instead of a blank screen. */
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('UI crash:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 p-6 text-center">
        <div className="card max-w-md p-8">
          <h1 className="text-2xl">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-500">The page hit an unexpected problem. Reloading usually fixes it.</p>
          <button className="btn-primary mt-5" onClick={() => window.location.assign('/')}>Back to home</button>
        </div>
      </div>
    );
  }
}
