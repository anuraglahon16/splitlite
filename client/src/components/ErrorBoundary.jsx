import { Component } from 'react';

// Catches any rendering crash so the user sees a recovery screen, not a blank page.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { crashed: false };
  }

  static getDerivedStateFromError() {
    return { crashed: true };
  }

  componentDidCatch(error, info) {
    console.error('SplitLite crashed:', error, info.componentStack);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <main className="container">
        <div className="card center" role="alert" data-testid="crash-screen">
          <h1>Something went wrong</h1>
          <p className="muted">The page hit an unexpected error. Your data is safe.</p>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>{' '}
          <a href="/groups" className="btn">Go to your groups</a>
        </div>
      </main>
    );
  }
}
