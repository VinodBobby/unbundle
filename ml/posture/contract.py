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
)

BONES = (
    ("left_ear_tip", "nose"),
    ("right_ear_tip", "nose"),
    ("nose", "withers"),
    ("withers", "loin"),
    ("loin", "tail_base"),
    ("tail_base", "tail_tip"),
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

POSE_INPUT_SIZE = 192
POSE_INPUT_NAME = "image"
POSE_OUTPUT_NAME = "keypoints"
KEYPOINT_CONFIDENCE_MIN = 0.35
UNCERTAIN_CONFIDENCE = 0.4
