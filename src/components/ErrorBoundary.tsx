import { Component, type ReactNode } from "react";
import { clearSavedResults } from "../lib/cache";

/** A crash while drawing the page shows a way out instead of a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  startOver = () => {
    clearSavedResults();
    // Without ?repo=, so a repository that causes the crash is not loaded again.
    location.assign(location.pathname);
  };

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main role="alert" className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <h1 className="font-semibold text-2xl">Something went wrong</h1>
        <p className="text-muted">Starting over clears the results saved in this browser. Your GitHub token is kept.</p>
        <button type="button" onClick={this.startOver} className="pill">
          Start over
        </button>
      </main>
    );
  }
}
