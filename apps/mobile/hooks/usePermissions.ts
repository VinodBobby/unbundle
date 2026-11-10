import { useState, useCallback, useEffect } from "react";
import { Audio } from "expo-av";
import { Camera } from "expo-camera";
import type { PermissionStatus } from "@unbundle/capture";

function mapStatus(expoStatus: string): PermissionStatus {
  switch (expoStatus) {
    case "granted":
      return "granted";
    case "denied":
      return "denied";
    default:
      return "undetermined";
  }
}

export function usePermissions() {
  const [micStatus, setMicStatus] = useState<PermissionStatus>("undetermined");
  const [cameraStatus, setCameraStatus] =
    useState<PermissionStatus>("undetermined");

  // Check current permission state on mount
  useEffect(() => {
    let cancelled = false;

    async function checkPermissions() {
      const [micResult, cameraResult] = await Promise.all([
        Audio.getPermissionsAsync(),
        Camera.getCameraPermissionsAsync(),
      ]);
      if (!cancelled) {
        setMicStatus(mapStatus(micResult.status));
        setCameraStatus(mapStatus(cameraResult.status));
      }
    }

    checkPermissions();
    return () => {
      cancelled = true;
    };
  }, []);

  const requestPermissions = useCallback(async () => {
    const [micResult, cameraResult] = await Promise.all([
      Audio.requestPermissionsAsync(),
      Camera.requestCameraPermissionsAsync(),
    ]);
    const mic = mapStatus(micResult.status);
    const camera = mapStatus(cameraResult.status);
    setMicStatus(mic);
    setCameraStatus(camera);
    return { mic, camera };
  }, []);

  const isReady = micStatus === "granted" && cameraStatus === "granted";

  return { micStatus, cameraStatus, requestPermissions, isReady };
}
