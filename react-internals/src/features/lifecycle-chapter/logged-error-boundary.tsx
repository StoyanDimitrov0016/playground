import { Component, type ErrorInfo, type ReactNode } from "react";

import type { LifecyclePhase } from "./lifecycle-log";

export interface LoggedErrorBoundaryProps {
  log: (who: string, what: string, phase: LifecyclePhase) => void;
  children: ReactNode;
}

interface LoggedErrorBoundaryState {
  failed: boolean;
}

const WHO = "ErrorBoundary";

/** Catches errors thrown while rendering its children, and shows a fallback instead. */
export class LoggedErrorBoundary extends Component<
  LoggedErrorBoundaryProps,
  LoggedErrorBoundaryState
> {
  static getDerivedStateFromError(): LoggedErrorBoundaryState {
    return { failed: true };
  }

  override state: LoggedErrorBoundaryState = { failed: false };

  override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    this.props.log(WHO, "componentDidCatch", "commit");
  }

  override render(): ReactNode {
    if (this.state.failed) {
      this.props.log(WHO, "render fallback (after getDerivedStateFromError)", "render");

      return (
        <p className="text-sm text-red-300">Something broke. The boundary shows this instead.</p>
      );
    }

    return this.props.children;
  }
}
