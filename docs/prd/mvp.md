# MVP Scope

## What's In

- Session-based audio capture (foreground only)
- Optional video overlay for body language
- On-device posture estimate from a 22-point skeleton (ears, tail and mouth included): Apple Vision keypoints on iOS 17+, a flagged TFLite prototype on internal Android builds, example skeleton elsewhere
- One dog per session
- Structured confidence-scored analysis results
- Dog profile management (CRUD)
- Session history
- Owner feedback loop (was the analysis accurate?)
- Safety disclaimers on all results
- Probabilistic language throughout

## What's Out

- Multi-dog detection and separation
- Background listening / always-on capture
- Bundled pose-network weights (keypoints run through ONNX once a detector is exported; audio inference stays stubbed)
- Payment or subscription features
- Social features (sharing, community)
- Veterinary integrations
- Free-form English "dog speech" translation
- Web app (admin tool deferred)

## Success Metrics

- Sessions per active user per week (target: >= 3)
- Feedback submission rate (target: >= 30% of sessions)
- Feedback accuracy rate (target: baseline, then improve)
- DAU/MAU ratio (target: >= 0.2 for engaged users)
- Crash-free session rate (target: >= 99%)
