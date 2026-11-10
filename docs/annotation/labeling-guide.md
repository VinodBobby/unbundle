# Audio/Video Labeling Guide

## What to Label

For each audio clip:

1. **Vocalization type** — bark, whine, growl, howl, yelp, pant, or other
2. **Estimated arousal** — low, medium, or high
3. **Estimated valence** — positive, neutral, or negative
4. **Timestamp ranges** — start and end of each vocalization segment

For video clips (when available):

1. **Body language cues** — tail position, ear position, body posture
2. **Frame timestamps** for each observed cue

Use these cue strings when they fit, so labels match the on-device posture head:

- tail carried high, tail level with the back, tail carried low, tail tucked
- tail moving rapidly, tail moving slowly
- ears forward, ears neutral, ears back, ears flattened
- standing posture, play bow, crouched posture, lying posture
- weight shifted forward, head raised
- mouth closed, mouth open, tongue out

## Handling Ambiguous Clips

- If a vocalization doesn't clearly fit one type, label as "other" and add a note
- If arousal or valence is unclear, choose the nearest option and flag for review
- If multiple dogs are audible, flag the clip with "multiple-dogs-detected"

## Expert Review

Flag clips for canine behavior advisor review when:

- Vocalization type is ambiguous
- The clip may indicate distress or discomfort
- Labelers disagree on arousal or valence
- The behavioral context is unusual or complex

## Quality Standards

- Target inter-annotator agreement: >= 80% on vocalization type
- Target agreement: >= 70% on arousal and valence
- Each clip should be labeled by at least 2 independent annotators
- Disagreements are resolved by the canine behavior advisor

## Head and Tail Keypoints

When labeling keypoints, mark these in addition to the body points:

- **Ear base and ear tip** for each visible ear. The base is where the ear leaves the skull; the tip is the farthest point of the ear flap. Label drop ears the same way, even when the tip hangs below the base.
- **Tail base, tail midpoint, tail tip.** The midpoint is halfway along the tail, following its curve.
- **Chin** at the front of the lower jaw.
- **Tongue tip** only when the tongue shows past the lips. Leave it unlabeled when the mouth is closed.
