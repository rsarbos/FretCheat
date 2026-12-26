import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#ECECE8] text-[#181A20] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white/90 backdrop-blur-xl rounded-3xl p-7 border border-white shadow-[0_24px_60px_rgba(0,0,0,0.12)] text-center space-y-4">
            <h1 className="text-xl font-bold tracking-tight">Something tripped up in the Studio</h1>
            <p className="text-sm text-[#525250]">
              Reload the workspace to reset the audio engine and fretboard cleanly.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#181A20] text-[#2EFF66] text-xs font-bold cursor-pointer hover:bg-[#272A33] transition-colors"
            >
              Reload FretCheat
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
