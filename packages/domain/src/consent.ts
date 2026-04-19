export const ConsentType = {
  MicrophoneAccess: "microphone-access",
  CameraAccess: "camera-access",
  ClipUpload: "clip-upload",
  AnalyticsCollection: "analytics-collection",
} as const;
export type ConsentType = (typeof ConsentType)[keyof typeof ConsentType];

export const ConsentStatus = {
  Granted: "granted",
  Denied: "denied",
  NotAsked: "not-asked",
  Revoked: "revoked",
} as const;
export type ConsentStatus = (typeof ConsentStatus)[keyof typeof ConsentStatus];

export interface ConsentRecord {
  type: ConsentType;
  status: ConsentStatus;
  grantedAt: string | null;
  revokedAt: string | null;
}
