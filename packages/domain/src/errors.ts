export const ErrorCode = {
  NotFound: "NOT_FOUND",
  Unauthorized: "UNAUTHORIZED",
  Forbidden: "FORBIDDEN",
  ValidationError: "VALIDATION_ERROR",
  SessionAlreadyActive: "SESSION_ALREADY_ACTIVE",
  SessionNotActive: "SESSION_NOT_ACTIVE",
  ClipTooLarge: "CLIP_TOO_LARGE",
  ClipInvalidFormat: "CLIP_INVALID_FORMAT",
  AnalysisInProgress: "ANALYSIS_IN_PROGRESS",
  AnalysisFailed: "ANALYSIS_FAILED",
  RateLimited: "RATE_LIMITED",
  InternalError: "INTERNAL_ERROR",
} as const;
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface ApiError {
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface ApiResponse<T> {
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}
