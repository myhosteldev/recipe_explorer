import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'Something went wrong while syncing your kitchen account.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('quota')) {
          friendly =
            'Daily database quota has been reached for today. Your local session remains usable and cloud quota resets at midnight Pacific.';
        } else if (
          parsed.error.toLowerCase().includes('offline') ||
          parsed.error.toLowerCase().includes('unavailable')
        ) {
          friendly =
            'Could not reach Google Cloud Firestore right now. Please check your internet connection or disable strict tracker blockers for firestore.googleapis.com, then reload.';
        } else if (parsed.error.toLowerCase().includes('permission')) {
          friendly =
            'Your session needs a quick refresh to verify account access. Please sign in again.';
        }
      }
    } catch {
      if (error.message) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error boundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E4E5EA] rounded-2xl p-7 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#FFF4F0] text-[#A92F14] flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-[#18191D]">
            Account Sync Interrupted
          </h1>
          <p className="text-sm text-[#5B5E68] leading-relaxed">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#A92F14] hover:bg-[#8D2610] rounded-lg transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reload Recipe Explorer</span>
          </button>
        </div>
      </div>
    );
  }
}
