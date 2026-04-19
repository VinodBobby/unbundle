import { useState, useRef, useCallback } from "react";
import { Audio } from "expo-av";

export interface AudioRecordingState {
  isRecording: boolean;
  recordingUri: string | null;
  durationMs: number;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<{ uri: string; durationMs: number }>;
  cancelRecording: () => Promise<void>;
}

export function useAudioRecording(): AudioRecordingState {
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState(0);

  const startRecording = useCallback(async () => {
    // Configure audio mode for recording
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    // Create and start a new recording
    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY,
    );

    recordingRef.current = recording;
    setIsRecording(true);
    setRecordingUri(null);
    setDurationMs(0);
  }, []);

  const stopRecording = useCallback(async () => {
    const recording = recordingRef.current;
    if (!recording) {
      throw new Error("No active recording to stop");
    }

    await recording.stopAndUnloadAsync();

    // Restore audio mode so playback works normally
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
    });

    const uri = recording.getURI();
    if (!uri) {
      throw new Error("Recording produced no URI");
    }

    const status = await recording.getStatusAsync();
    const duration = status.durationMillis ?? 0;

    recordingRef.current = null;
    setIsRecording(false);
    setRecordingUri(uri);
    setDurationMs(duration);

    return { uri, durationMs: duration };
  }, []);

  const cancelRecording = useCallback(async () => {
    const recording = recordingRef.current;
    if (!recording) {
      return;
    }

    try {
      await recording.stopAndUnloadAsync();
    } catch {
      // Ignore errors when cancelling — the recording may already be stopped
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
    });

    recordingRef.current = null;
    setIsRecording(false);
    setRecordingUri(null);
    setDurationMs(0);
  }, []);

  return {
    isRecording,
    recordingUri,
    durationMs,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
