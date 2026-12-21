import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] p-6">
          <div className="max-w-md w-full bg-white border border-[#E4E7EC] rounded-lg p-6 text-center">
            <AlertCircle className="w-8 h-8 text-[#DC2626] mx-auto" />
            <h1 className="mt-3 text-lg font-semibold text-[#101828]">Đã xảy ra lỗi hiển thị</h1>
            <p className="mt-2 text-sm text-[#667085]">{this.state.message || 'Vui lòng tải lại trang.'}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#155EEF] rounded-md hover:bg-[#2970FF]"
            >
              <RefreshCw className="w-4 h-4" />
              Tải lại ứng dụng
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
