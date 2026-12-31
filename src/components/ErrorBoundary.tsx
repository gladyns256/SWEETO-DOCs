import React from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { isStaleChunkError, reloadOnceForStaleChunk } from '../utils/lazyWithReload';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Top-level React Error Boundary so an unexpected runtime error inside any studio
 * never renders a blank screen. Local drafts remain safely stored in localStorage.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[SWEETO DOCs ErrorBoundary]', error, info.componentStack);
    if (isStaleChunkError(error)) {
      reloadOnceForStaleChunk();
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReturnHome = () => {
    try {
      window.history.replaceState(null, '', '/');
    } catch {
      // Ignore history restrictions
    }
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isFr =
      typeof document !== 'undefined' &&
      (document.documentElement.lang || navigator.language || 'fr')
        .toLowerCase()
        .startsWith('fr');

    return (
      <div className="min-h-screen bg-[#F4F8FF] text-[#071738] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white border border-blue-100 shadow-xl p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-serif text-xl font-extrabold text-[#071738]">
              {isFr ? 'Une erreur inattendue est survenue' : 'Something went wrong'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {isFr
                ? 'Vos brouillons sauvegardés dans le navigateur sont en sécurité. Rechargez la page ou revenez à l’accueil pour continuer.'
                : 'Your saved drafts remain safely stored in your browser. Reload the page or return to the home screen to continue.'}
            </p>
          </div>
          {this.state.errorMessage && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] font-mono text-slate-500 break-words">
              {this.state.errorMessage}
            </div>
          )}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full sm:w-auto h-10 px-5 rounded-full bg-[#071738] hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isFr ? 'Recharger la page' : 'Reload page'}</span>
            </button>
            <button
              type="button"
              onClick={this.handleReturnHome}
              className="w-full sm:w-auto h-10 px-5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[#071738] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{isFr ? 'Retour à l’accueil' : 'Return Home'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
