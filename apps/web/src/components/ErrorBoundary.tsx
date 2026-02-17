import React from 'react';

interface Props {
  children: React.ReactNode;
  name: string;
}

interface State {
  hasError: boolean;
}

/**
 * 機能単位エラーバウンダリ
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <div className="rounded-lg border border-red-400 bg-red-50 p-4 text-red-700">{this.props.name} でエラーが発生しました。</div>;
    }

    return this.props.children;
  }
}
