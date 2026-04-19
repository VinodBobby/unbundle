/**
 * Unbundle Design System Tokens
 *
 * Single source of truth for all visual constants.
 * Every screen and component imports from here — no raw hex values elsewhere.
 */

export const color = {
  primary: "#48a398",
  primaryLight: "#e8f5f3",
  primaryMuted: "#c5e4df",
  primarySurface: "#f0f9f7",

  background: "#fafafa",
  surface: "#ffffff",
  surfaceMuted: "#f3f4f6",
  surfaceSubtle: "#f9fafb",

  textPrimary: "#111827",
  textSecondary: "#374151",
  textTertiary: "#6b7280",
  textMuted: "#9ca3af",
  textInverse: "#ffffff",

  success: "#22c55e",
  successMuted: "#dcfce7",
  error: "#dc2626",
  errorLight: "#fef2f2",
  errorBorder: "#fecaca",
  warning: "#f59e0b",
  warningMedium: "#eab308",

  record: "#ef4444",
  stopButton: "#374151",

  borderDefault: "#e5e7eb",
  borderInput: "#d1d5db",

  confidenceHigh: "#22c55e",
  confidenceMid: "#eab308",
  confidenceLow: "#ef4444",

  stateAlert: "#f59e0b",
  statePlay: "#22c55e",
  stateAttention: "#3b82f6",
  stateFrustration: "#f97316",
  stateDistress: "#ef4444",
  stateDiscomfort: "#dc2626",
  stateUncertain: "#9ca3af",
} as const;

export const font = {
  display: { fontSize: 36, fontWeight: "700" as const },
  h1: { fontSize: 24, fontWeight: "700" as const },
  h2: { fontSize: 18, fontWeight: "600" as const },
  h3: { fontSize: 15, fontWeight: "600" as const },
  body: { fontSize: 15, fontWeight: "400" as const },
  bodySmall: { fontSize: 14, fontWeight: "400" as const },
  label: { fontSize: 13, fontWeight: "500" as const },
  caption: { fontSize: 11, fontWeight: "400" as const },
  button: { fontSize: 16, fontWeight: "600" as const },
  buttonSmall: { fontSize: 15, fontWeight: "600" as const },
  timer: { fontSize: 48, fontWeight: "300" as const },
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 48,
} as const;

export const radius = {
  sm: 4,
  md: 10,
  lg: 12,
  pill: 20,
} as const;

export const lineHeight = {
  tight: 18,
  normal: 22,
  relaxed: 24,
} as const;

export const opacity = {
  disabled: 0.5,
} as const;
