import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { CaptureSession, type CaptureState } from "@unbundle/capture";
import {
  ExternalPoseSource,
  MockInferenceProvider,
  OnDevicePostureSession,
  applyPostureEvidence,
  createPoseEstimator,
  type DogPose,
  type PostureFrameResult,
  type VideoFrame,
} from "@unbundle/inference";
import { createSession, endSession, uploadClip, analyzeSession } from "@unbundle/api-client";
import type { AnalysisResult, CaptureMode } from "@unbundle/domain";
import { Platform } from "react-native";
import { usePermissions } from "./usePermissions";
import { useAudioRecording } from "./useAudioRecording";
import { useApp } from "../context/AppContext";

const mockInference = new MockInferenceProvider();

interface AnalysisSessionOptions {
  /** Keypoint model feeding live camera skeletons, or null to show the example skeleton. */
  liveKeypointModel?: string | null;
}

export function useAnalysisSession({ liveKeypointModel = null }: AnalysisSessionOptions = {}) {
  const { client, isAuthenticated, selectedDog } = useApp();
  const sessionRef = useRef(new CaptureSession("audio-only"));
  const [state, setState] = useState<CaptureState>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const postureSession = useMemo(
    () =>
      new OnDevicePostureSession(
        liveKeypointModel ? new ExternalPoseSource(liveKeypointModel) : createPoseEstimator(),
      ),
    [liveKeypointModel],
  );
  const postureSessionRef = useRef(postureSession);
  postureSessionRef.current = postureSession;
  const postureFrameRef = useRef<PostureFrameResult | null>(null);
  const [postureFrame, setPostureFrame] = useState<PostureFrameResult | null>(null);

  const { requestPermissions, isReady, micStatus, cameraStatus } = usePermissions();
  const { startRecording, stopRecording, cancelRecording, recordingUri, isRecording } =
    useAudioRecording();

  useEffect(() => {
    const session = sessionRef.current;
    session.onStateChange = (newState) => {
      setState(newState);
    };
    return () => {
      session.onStateChange = null;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (state !== "recording") return;
    const posture = postureSession;
    posture.reset();
    postureFrameRef.current = null;
    setPostureFrame(null);
    if (posture.source !== "preview") return;

    let cancelled = false;
    const tick = () => {
      void posture.ingest({ width: 192, height: 192, timestampMs: Date.now() }).then((frame) => {
        if (cancelled) return;
        postureFrameRef.current = frame;
        setPostureFrame(frame);
      });
    };
    tick();
    const id = setInterval(tick, 350);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [state, postureSession]);

  const start = useCallback(async () => {
    const session = sessionRef.current;
    setResult(null);
    setSessionId(null);
    postureFrameRef.current = null;
    setPostureFrame(null);
    // Retry from an error, or a new capture after a result, starts from idle.
    session.reset();
    session.start();

    try {
      const cameraGranted = isReady || (await requestPermissions()).camera === "granted";
      // The session screen mounts the camera whenever camera permission is granted.
      const captureMode: CaptureMode = cameraGranted ? "audio-video" : "audio-only";
      session.setCaptureMode(captureMode);
      session.permissionsGranted();

      // Create server-side session if authenticated
      if (isAuthenticated && selectedDog) {
        const serverSession = await createSession(client, {
          dogProfileId: selectedDog.id,
          captureMode,
          deviceInfo: {
            platform: Platform.OS as "ios" | "android",
            osVersion: String(Platform.Version),
            deviceModel: "unknown",
          },
        });
        setSessionId(serverSession.id);
      }

      await startRecording();
      session.record();

      timerRef.current = setInterval(() => {
        setElapsedMs(session.elapsedMs);
      }, 100);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Permission denied";
      session.permissionsDenied(message);
    }
  }, [isReady, requestPermissions, startRecording, client, isAuthenticated, selectedDog]);

  const stop = useCallback(async () => {
    const session = sessionRef.current;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setElapsedMs(session.elapsedMs);

    try {
      await stopRecording();
      const postureReading = postureFrameRef.current?.reading ?? null;
      session.stop();

      let analysisResult: AnalysisResult;

      if (isAuthenticated && sessionId) {
        // Upload clip and analyze via API
        if (recordingUri) {
          const response = await fetch(recordingUri);
          const blob = await response.blob();
          await uploadClip(client, sessionId, blob, "recording.wav");
        }
        await endSession(client, sessionId);
        analysisResult = await analyzeSession(client, sessionId);
      } else {
        // Fallback to mock inference
        analysisResult = await mockInference.analyze("mock-session");
      }

      if (postureReading) {
        analysisResult = applyPostureEvidence(analysisResult, postureReading);
      }

      setResult(analysisResult);
      session.complete();
    } catch {
      session.fail("Analysis failed");
    }
  }, [stopRecording, client, isAuthenticated, sessionId, recordingUri]);

  const cancel = useCallback(async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    await cancelRecording();
    sessionRef.current.cancel();
    postureSessionRef.current.reset();
    postureFrameRef.current = null;
    setPostureFrame(null);
    setElapsedMs(0);
    setResult(null);
    setSessionId(null);
  }, [cancelRecording]);

  const pushVideoFrame = useCallback(async (frame: VideoFrame) => {
    const result = await postureSessionRef.current.ingest(frame);
    postureFrameRef.current = result;
    setPostureFrame(result);
  }, []);

  const pushLivePose = useCallback((pose: DogPose) => {
    if (sessionRef.current.state !== "recording") return;
    const result = postureSessionRef.current.ingestPose(pose);
    postureFrameRef.current = result;
    setPostureFrame(result);
  }, []);

  return {
    state,
    start,
    stop,
    cancel,
    elapsedMs,
    result,
    sessionId,
    recordingUri,
    micStatus,
    cameraStatus,
    isRecording,
    postureFrame,
    pushVideoFrame,
    pushLivePose,
  };
}
