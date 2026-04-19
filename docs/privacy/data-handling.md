# Privacy & Data Handling

## Capture Rules

- Camera and microphone access is **session-scoped only**
- Capture starts only on explicit user action (tap record)
- Capture stops when the session ends
- **No background audio or video capture** — the app must not access mic or camera outside an active session

## Upload & Storage

- Clip upload requires **explicit consent per session**
- Users can delete their clips at any time — deletion is a **hard delete** from storage
- Clips are stored in S3-compatible object storage with per-user isolation
- Upload endpoints validate file type and size (max 60s audio, max 30s video for MVP)

## Analytics

- Analytics events must **never contain audio or video content**
- Only metadata is tracked: session duration, event counts, confidence scores
- Analytics collection requires user consent

## User Data

- Dog profiles contain no PII beyond the dog's name
- No owner photos or location data are stored
- All API endpoints require authentication
- No anonymous access

## Compliance

- GDPR/CCPA deletion endpoint required before beta launch
- Users must be able to export their data
- Data retention policy must be documented before public launch
- Privacy policy must be reviewed by legal advisor

## Review Process

Any change that touches the following requires privacy review:
- Camera or microphone access
- Data upload or storage
- Analytics event definitions
- User profiling or behavioral tracking
- Third-party service integrations
