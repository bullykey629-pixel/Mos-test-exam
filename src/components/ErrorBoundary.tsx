import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, ErrorInfo, ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  recoveryCount: number;
}

function isDomTranslationMutationError(error: Error | null | undefined): boolean {
  const name = error?.name || "";
  const msg = error?.message || "";
  return (
    name === "NotFoundError" ||
    msg.includes("insertBefore") ||
    msg.includes("removeChild") ||
    msg.includes("replaceChild")
  );
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: "",
    recoveryCount: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      message: error?.message || "An unexpected error occurred.",
    };
  }

  componentDidCatch(error: Error, _info: ErrorInfo) {
    // Auto-recover silently from transient browser translator DOM mutations (Chrome Translate)
    if (isDomTranslationMutationError(error) && this.state.recoveryCount < 3) {
      window.setTimeout(() => {
        this.setState((prev) => ({
          hasError: false,
          message: "",
          recoveryCount: prev.recoveryCount + 1,
        }));
      }, 0);
    }
  }

  handleSoftRecover = () => {
    this.setState({ hasError: false, message: "" });
  };

  handleReset = () => {
    this.setState({ hasError: false, message: "" });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div className="space-y-1">
                <h1 className="font-display text-lg font-bold text-slate-950">
                  Something went wrong
                </h1>
                <p className="text-sm text-slate-600">
                  Mock Test ran into a display error. Your saved papers and history are completely
                  safe.
                </p>
                {this.state.message && (
                  <p className="text-xs font-mono text-red-700 bg-red-50 border border-red-100 rounded-lg px-2.5 py-1.5 mt-2 break-words">
                    {this.state.message}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={this.handleSoftRecover}
                className="pressable px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={this.handleReset}
                className="pressable inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reload Mock Test
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
