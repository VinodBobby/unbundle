import type { CaptureMode } from "@unbundle/domain";

export type CaptureState =
  | "idle"
  | "requesting-permissions"
  | "ready"
  | "recording"
  | "stopping"
  | "processing"
  | "complete"
  | "error";

type StateChangeCallback = (state: CaptureState, prev: CaptureState) => void;

const VALID_TRANSITIONS: Record<CaptureState, CaptureState[]> = {
  idle: ["requesting-permissions"],
  "requesting-permissions": ["ready", "error"],
  ready: ["recording", "idle"],
  recording: ["stopping", "error"],
  stopping: ["processing", "error"],
  processing: ["complete", "error"],
  complete: ["idle"],
  error: ["idle"],
};

export class CaptureSession {
  private _state: CaptureState = "idle";
  private _captureMode: CaptureMode;
  private _startedAt: number | null = null;
  private _stoppedAt: number | null = null;
  private _onStateChange: StateChangeCallback | null = null;
  private _errorMessage: string | null = null;

  constructor(captureMode: CaptureMode = "audio-only") {
    this._captureMode = captureMode;
  }

  get state(): CaptureState {
    return this._state;
  }

  get captureMode(): CaptureMode {
    return this._captureMode;
  }

  /** Fixed once recording starts; set it after permissions resolve. */
  setCaptureMode(mode: CaptureMode): void {
    if (this._state === "recording" || this._state === "stopping" || this._state === "processing") {
      throw new Error(`Cannot change capture mode while ${this._state}`);
    }
    this._captureMode = mode;
  }

  get elapsedMs(): number {
    if (!this._startedAt) return 0;
    const end = this._stoppedAt ?? Date.now();
    return end - this._startedAt;
  }

  get errorMessage(): string | null {
    return this._errorMessage;
  }

  set onStateChange(cb: StateChangeCallback | null) {
    this._onStateChange = cb;
  }

  private transition(next: CaptureState): void {
    const allowed = VALID_TRANSITIONS[this._state];
    if (!allowed?.includes(next)) {
      throw new Error(`Invalid transition: ${this._state} → ${next}`);
    }
    const prev = this._state;
    this._state = next;
    this._onStateChange?.(next, prev);
  }

  start(): void {
    this._errorMessage = null;
    this.transition("requesting-permissions");
  }

  permissionsGranted(): void {
    this.transition("ready");
  }

  permissionsDenied(reason: string): void {
    this._errorMessage = reason;
    this.transition("error");
  }

  record(): void {
    this._startedAt = Date.now();
    this._stoppedAt = null;
    this.transition("recording");
  }

  stop(): void {
    this._stoppedAt = Date.now();
    this.transition("stopping");
    this.transition("processing");
  }

  complete(): void {
    this.transition("complete");
  }

  fail(message: string): void {
    this._errorMessage = message;
    this._state = "error";
    this._onStateChange?.("error", this._state);
  }

  cancel(): void {
    this._stoppedAt = Date.now();
    this._state = "idle";
    this._startedAt = null;
    this._stoppedAt = null;
    this._onStateChange?.("idle", this._state);
  }

  reset(): void {
    if (this._state === "complete" || this._state === "error") {
      this.transition("idle");
    }
    this._startedAt = null;
    this._stoppedAt = null;
    this._errorMessage = null;
  }
}
