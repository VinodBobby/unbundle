import type { CaptureMode, LikelyState } from "@unbundle/domain";

export type AnalyticsEvent =
  | { type: "session_started"; sessionId: string; captureMode: CaptureMode; dogProfileId: string }
  | { type: "session_ended"; sessionId: string; durationMs: number }
  | {
      type: "analysis_received";
      sessionId: string;
      overallConfidence: number;
      primaryState: LikelyState;
    }
  | { type: "feedback_submitted"; sessionId: string; accurate: boolean }
  | { type: "permission_requested"; kind: "microphone" | "camera" }
  | { type: "permission_result"; kind: "microphone" | "camera"; granted: boolean }
  | { type: "app_opened" }
  | { type: "profile_created"; dogProfileId: string };
