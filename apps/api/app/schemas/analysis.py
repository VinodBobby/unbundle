from typing import Literal

from pydantic import BaseModel, Field

DISCLAIMER_TEXT = (
    "This is a behavioral estimate, not a diagnosis. "
    "It is not veterinary advice. When in doubt, consult a "
    "veterinarian or certified animal behaviorist."
)


class VocalizationDetection(BaseModel):
    type: Literal["bark", "whine", "growl", "howl", "yelp", "pant", "other"]
    confidence: float = Field(ge=0, le=1)
    start_offset_ms: int = Field(ge=0)
    end_offset_ms: int = Field(ge=0)


class BodyLanguageCue(BaseModel):
    cue: str
    confidence: float = Field(ge=0, le=1)
    frame_timestamp_ms: int | None = Field(None, ge=0)


class BehaviorEstimate(BaseModel):
    likely_state: Literal[
        "alert", "play", "attention-seeking", "frustration",
        "distress", "discomfort", "uncertain",
    ]
    confidence: float = Field(ge=0, le=1)
    arousal: Literal["low", "medium", "high"]
    valence: Literal["positive", "neutral", "negative"]


class AnalysisResultResponse(BaseModel):
    id: str
    session_id: str
    model_version: str
    created_at: str
    vocalizations: list[VocalizationDetection]
    body_language_cues: list[BodyLanguageCue]
    primary_estimate: BehaviorEstimate
    alternative_estimates: list[BehaviorEstimate]
    overall_confidence: float = Field(ge=0, le=1)
    insufficient_signal_flags: list[str]
    evidence: list[str]
    suggested_next_step: str | None
    disclaimer: str = DISCLAIMER_TEXT
