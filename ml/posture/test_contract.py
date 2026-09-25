from contract import (
    BONES,
    KEYPOINT_CONFIDENCE_MIN,
    KEYPOINTS,
    POSE_INPUT_NAME,
    POSE_INPUT_SIZE,
    POSE_OUTPUT_NAME,
    UNCERTAIN_CONFIDENCE,
)


def test_keypoint_order_matches_runtime():
    assert len(KEYPOINTS) == 17
    assert KEYPOINTS[0] == "nose"
    assert KEYPOINTS[3] == "withers"
    assert KEYPOINTS[9] == "tail_base"
    assert len(set(KEYPOINTS)) == 17


def test_bones_reference_known_keypoints():
    assert len(BONES) == 16
    for start, end in BONES:
        assert start in KEYPOINTS
        assert end in KEYPOINTS


def test_export_names():
    assert POSE_INPUT_SIZE == 192
    assert POSE_INPUT_NAME == "image"
    assert POSE_OUTPUT_NAME == "keypoints"
    assert KEYPOINT_CONFIDENCE_MIN == 0.35
    assert UNCERTAIN_CONFIDENCE == 0.4


if __name__ == "__main__":
    test_keypoint_order_matches_runtime()
    test_bones_reference_known_keypoints()
    test_export_names()
