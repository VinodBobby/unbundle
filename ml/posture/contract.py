"""Pose-network contract for on-device export.

Keypoint order must match packages/inference/src/posture/skeleton.ts.
The posture head that maps a skeleton to a behavioral state lives in that package.
"""

KEYPOINTS = (
    "nose",
    "left_ear_tip",
    "right_ear_tip",
    "withers",
    "left_elbow",
    "right_elbow",
    "left_front_paw",
    "right_front_paw",
    "loin",
    "tail_base",
    "tail_tip",
    "left_stifle",
    "right_stifle",
    "left_hock",
    "right_hock",
    "left_hind_paw",
    "right_hind_paw",
    # Appended in contract v2; indices 0-16 are unchanged.
    "left_ear_base",
    "right_ear_base",
    "tail_mid",
    "chin",
    "tongue_tip",
)

BONES = (
    ("nose", "left_ear_base"),
    ("left_ear_base", "left_ear_tip"),
    ("nose", "right_ear_base"),
    ("right_ear_base", "right_ear_tip"),
    ("nose", "chin"),
    ("chin", "tongue_tip"),
    ("nose", "withers"),
    ("withers", "loin"),
    ("loin", "tail_base"),
    ("tail_base", "tail_mid"),
    ("tail_mid", "tail_tip"),
    ("withers", "left_elbow"),
    ("left_elbow", "left_front_paw"),
    ("withers", "right_elbow"),
    ("right_elbow", "right_front_paw"),
    ("tail_base", "left_stifle"),
    ("left_stifle", "left_hock"),
    ("left_hock", "left_hind_paw"),
    ("tail_base", "right_stifle"),
    ("right_stifle", "right_hock"),
    ("right_hock", "right_hind_paw"),
)

# Drawn only when the middle point is missing: (from, to, via).
BRIDGE_BONES = (
    ("nose", "left_ear_tip", "left_ear_base"),
    ("nose", "right_ear_tip", "right_ear_base"),
    ("tail_base", "tail_tip", "tail_mid"),
)

POSE_INPUT_SIZE = 192
POSE_INPUT_NAME = "image"
POSE_OUTPUT_NAME = "keypoints"
KEYPOINT_CONFIDENCE_MIN = 0.35
UNCERTAIN_CONFIDENCE = 0.4
