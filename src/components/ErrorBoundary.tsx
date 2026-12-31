import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Something went wrong while loading your progress.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('App error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F8FC] p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-neutral-200 p-6 space-y-3 text-center shadow-sm">
            <h1 className="text-lg font-bold text-neutral-900">Unable to sync progress</h1>
            <p className="text-xs text-neutral-600 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold"
            >
              Reload UniSpeak
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
