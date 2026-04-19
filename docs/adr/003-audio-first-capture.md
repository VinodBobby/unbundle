# ADR-003: Audio-First Capture Architecture

## Status

Accepted

## Context

Dog behavioral interpretation can use audio (vocalizations) and video (body language) signals. We need to decide which is primary for the MVP.

Audio advantages:
- Carries high-signal information (bark type, pitch, duration, pattern)
- Lower battery and processing cost than video
- Works in more scenarios (dog not in frame, low light)
- Simpler capture pipeline

Video advantages:
- Body language cues add context
- Visual evidence is intuitive for users

## Decision

Audio is the primary signal. Video is optional supporting evidence.

- `audio-only` is a valid capture mode
- `audio-video` is available but not required
- The inference pipeline must work with audio-only input
- Video analysis adds body language cues when available but never blocks results

## Consequences

- Simpler MVP: mic capture is the minimum viable feature
- Lower battery usage for audio-only sessions
- Body language analysis is an additive enhancement, not a blocker
- Users with older devices or denied camera permissions can still use the app
- Future: on-device audio inference via ONNX is a natural extension
