//
//  HybridDogPoseDetector.swift
//  UnbundleDogPose
//

import AVFoundation
import CoreMedia
import NitroModules
import Vision
import VisionCamera

class HybridDogPoseDetector: HybridDogPoseDetectorSpec {
  var isSupported: Bool {
    if #available(iOS 17.0, *) {
      return true
    }
    return false
  }

  func detect(frame: any HybridFrameSpec) throws -> [AnimalPoseObservation] {
    guard #available(iOS 17.0, *) else {
      return []
    }
    guard let nativeFrame = frame as? any NativeFrame else {
      throw RuntimeError.error(withMessage: "Frame is not a VisionCamera NativeFrame.")
    }
    guard let sampleBuffer = nativeFrame.sampleBuffer else {
      throw RuntimeError.error(withMessage: "Frame has no CMSampleBuffer.")
    }

    let request = VNDetectAnimalBodyPoseRequest()
    let handler = VNImageRequestHandler(
      cmSampleBuffer: sampleBuffer,
      orientation: Self.cgOrientation(frame.orientation, isMirrored: frame.isMirrored),
      options: [:])
    try handler.perform([request])

    guard let results = request.results else {
      return []
    }
    return results.map { Self.observation(from: $0) }
  }

  /// Same mapping VisionCamera uses for its own Vision and photo pipelines.
  private static func cgOrientation(_ orientation: CameraOrientation, isMirrored: Bool)
    -> CGImagePropertyOrientation
  {
    switch orientation {
    case .up:
      return isMirrored ? .upMirrored : .up
    case .down:
      return isMirrored ? .downMirrored : .down
    case .left:
      return isMirrored ? .leftMirrored : .left
    case .right:
      return isMirrored ? .rightMirrored : .right
    }
  }

  @available(iOS 17.0, *)
  private static var jointNames: [(VNAnimalBodyPoseObservation.JointName, String)] {
    return [
      (.nose, "nose"),
      (.neck, "neck"),
      (.leftEye, "leftEye"),
      (.rightEye, "rightEye"),
      (.leftEarTop, "leftEarTop"),
      (.leftEarMiddle, "leftEarMiddle"),
      (.leftEarBottom, "leftEarBottom"),
      (.rightEarTop, "rightEarTop"),
      (.rightEarMiddle, "rightEarMiddle"),
      (.rightEarBottom, "rightEarBottom"),
      (.leftFrontElbow, "leftFrontElbow"),
      (.rightFrontElbow, "rightFrontElbow"),
      (.leftFrontKnee, "leftFrontKnee"),
      (.rightFrontKnee, "rightFrontKnee"),
      (.leftFrontPaw, "leftFrontPaw"),
      (.rightFrontPaw, "rightFrontPaw"),
      (.leftBackElbow, "leftBackElbow"),
      (.rightBackElbow, "rightBackElbow"),
      (.leftBackKnee, "leftBackKnee"),
      (.rightBackKnee, "rightBackKnee"),
      (.leftBackPaw, "leftBackPaw"),
      (.rightBackPaw, "rightBackPaw"),
      (.tailTop, "tailTop"),
      (.tailMiddle, "tailMiddle"),
      (.tailBottom, "tailBottom"),
    ]
  }

  /// Vision points are normalized with a bottom-left origin; JS expects top-left.
  @available(iOS 17.0, *)
  private static func observation(from observation: VNAnimalBodyPoseObservation)
    -> AnimalPoseObservation
  {
    var joints: [AnimalJoint] = []
    for (key, name) in jointNames {
      guard let point = try? observation.recognizedPoint(key), point.confidence > 0 else {
        continue
      }
      joints.append(
        AnimalJoint(
          name: name,
          x: Double(point.location.x),
          y: Double(1 - point.location.y),
          confidence: Double(point.confidence)))
    }
    return AnimalPoseObservation(confidence: Double(observation.confidence), joints: joints)
  }
}
