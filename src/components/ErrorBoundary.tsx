import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI render error caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-[100dvh] flex flex-col items-center justify-center bg-[#FCFBF8] text-[#1C211D] px-6 text-center space-y-5"
        >
          <div className="font-display text-2xl tracking-[0.22em]">SAND</div>
          <h1 className="text-xl font-semibold">خطایی در نمایش صفحه رخ داد</h1>
          <p className="text-sm text-[#4E5249] max-w-md leading-7">
            لطفاً صفحه را یک‌بار تازه‌سازی کنید. اگر مشکل ادامه داشت، از طریق پشتیبانی واتساپ با ما در تماس باشید.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-3 min-h-[44px] bg-[#1C211D] text-white text-sm font-medium"
            >
              تازه‌سازی صفحه
            </button>
            <a
              href="/"
              className="px-6 py-3 min-h-[44px] border border-[#C5B9A7] text-sm text-[#1C211D] inline-flex items-center"
            >
              بازگشت به خانه
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
