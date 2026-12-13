import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-light-surface text-light-on-surface flex items-center justify-center p-gutter-lg">
          <div className="max-w-md w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-gutter-sm text-light-error">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                error
              </span>
              <h1 className="font-headline text-title-lg text-light-on-surface">
                Unable to complete request
              </h1>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="self-start bg-light-primary text-light-on-primary hover:bg-light-primary-container rounded-md px-gutter-md py-gutter-sm font-label text-label-lg transition-colors duration-state-change"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
