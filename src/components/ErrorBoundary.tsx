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
        <div className="min-h-screen bg-[#0B0B0D] text-[#F4F1EA] flex items-center justify-center px-4">
          <div className="max-w-md w-full bg-[#17181C] border border-[#C9A86A]/30 rounded p-8 text-center">
            <h1 className="font-display text-3xl text-[#F4F1EA] mb-2">
              HELIOX FITNESS GYM
            </h1>
            <p className="text-sm text-[#9A9AA0] mb-6">
              Something interrupted this view. Reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-xs font-semibold bg-[#C9A86A] text-[#0B0B0D] rounded hover:bg-[#d8b97e] cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
