import { Component, type ReactNode } from "react";
import { Button } from "./ui/Button";
import { Message } from "./ui/States";

/** Shown instead of a blank page when the code of a page fails. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="pt-[16vh]" role="alert">
        <Message
          title="This page stopped working"
          action={
            <Button variant="primary" onClick={() => window.location.reload()}>
              Reload the page
            </Button>
          }
        >
          Something went wrong on our side. What you saved before is safe.
        </Message>
      </main>
    );
  }
}
