import { Component, type ReactNode } from "react";

import type { LifecyclePhase } from "./lifecycle-log";

export interface LoggedClassChildProps {
  label: string;
  shouldThrow: boolean;
  log: (who: string, what: string, phase: LifecyclePhase) => void;
}

interface LoggedClassChildState {
  renders: number;
}

const WHO = "ClassChild";

/** A class component that reports every lifecycle method React calls on it. */
export class LoggedClassChild extends Component<LoggedClassChildProps, LoggedClassChildState> {
  static getDerivedStateFromProps(props: LoggedClassChildProps): null {
    props.log(WHO, "static getDerivedStateFromProps", "render");

    return null;
  }

  constructor(props: LoggedClassChildProps) {
    super(props);
    props.log(WHO, "constructor", "render");
    this.state = { renders: 0 };
  }

  override shouldComponentUpdate(): boolean {
    this.props.log(WHO, "shouldComponentUpdate → true", "render");

    return true;
  }

  override getSnapshotBeforeUpdate(): null {
    this.props.log(WHO, "getSnapshotBeforeUpdate", "commit");

    return null;
  }

  override componentDidMount(): void {
    this.props.log(WHO, "componentDidMount", "commit");
  }

  override componentDidUpdate(): void {
    this.props.log(WHO, "componentDidUpdate", "commit");
  }

  override componentWillUnmount(): void {
    this.props.log(WHO, "componentWillUnmount", "commit");
  }

  override render(): ReactNode {
    this.props.log(WHO, "render", "render");

    if (this.props.shouldThrow) {
      throw new Error("ClassChild broke while rendering");
    }

    return <p className="text-ink text-sm">ClassChild says: {this.props.label}</p>;
  }
}
