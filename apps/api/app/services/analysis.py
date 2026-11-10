import random
import uuid
from datetime import datetime, timezone

from app.schemas.analysis import DISCLAIMER_TEXT

LIKELY_STATES = [
    "alert",
    "play",
    "attention-seeking",
    "frustration",
    "distress",
    "discomfort",
    "uncertain",
]
VOCALIZATION_TYPES = ["bark", "whine", "growl", "howl", "yelp", "pant", "other"]
AROUSAL_LEVELS = ["low", "medium", "high"]
VALENCES = ["positive", "neutral", "negative"]


def create_mock_analysis(session_id: str) -> dict:
    primary_state = random.choice(LIKELY_STATES)
    primary_confidence = round(random.uniform(0.45, 0.95), 2)
    alt_state = random.choice([s for s in LIKELY_STATES if s != primary_state])

    return {
        "id": str(uuid.uuid4()),
        "session_id": session_id,
        "model_version": "stub-v0",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "vocalizations": [
            {
                "type": random.choice(VOCALIZATION_TYPES),
                "confidence": round(random.uniform(0.6, 0.95), 2),
                "start_offset_ms": 0,
                "end_offset_ms": random.randint(500, 3000),
            },
        ],
        "body_language_cues": [
            {"cue": "tail wagging rapidly", "confidence": round(random.uniform(0.5, 0.9), 2)},
            {"cue": "ears forward", "confidence": round(random.uniform(0.4, 0.85), 2)},
        ],
        "primary_estimate": {
            "likely_state": primary_state,
            "confidence": primary_confidence,
            "arousal": random.choice(AROUSAL_LEVELS),
            "valence": random.choice(VALENCES),
        },
        "alternative_estimates": [
            {
                "likely_state": alt_state,
                "confidence": round(random.uniform(0.1, primary_confidence * 0.7), 2),
                "arousal": random.choice(AROUSAL_LEVELS),
                "valence": random.choice(VALENCES),
            },
        ],
        "overall_confidence": primary_confidence,
        "insufficient_signal_flags": [],
        "evidence": [
            f"Detected {random.choice(VOCALIZATION_TYPES)} with "
            f"{random.choice(AROUSAL_LEVELS)} arousal",
            f"Body posture suggests {random.choice(VALENCES)} valence",
        ],
        "suggested_next_step": (
            "Consider consulting a veterinarian or certified animal behaviorist"
            if primary_state == "distress"
            else "Continue observing — capture another session for more data"
        ),
        "disclaimer": DISCLAIMER_TEXT,
    }
