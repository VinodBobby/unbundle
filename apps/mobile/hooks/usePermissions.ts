import { useState, useCallback } from "react";
import type { PermissionStatus } from "@unbundle/capture";

export function usePermissions() {
  const [micStatus, setMicStatus] = useState<PermissionStatus>("undetermined");
  const [cameraStatus, setCameraStatus] = useState<PermissionStatus>("undetermined");

  const requestPermissions = useCallback(async () => {
    // TODO: Replace with real Expo permission checks
    // import * as Camera from 'expo-camera';
    // import { Audio } from 'expo-av';
    setMicStatus("granted");
    setCameraStatus("granted");
  }, []);

  return { micStatus, cameraStatus, requestPermissions };
}
