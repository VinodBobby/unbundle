export type PermissionKind = "microphone" | "camera";
export type PermissionStatus = "granted" | "denied" | "undetermined";

export interface PermissionChecker {
  check(kind: PermissionKind): Promise<PermissionStatus>;
  request(kind: PermissionKind): Promise<PermissionStatus>;
}

export class MockPermissionChecker implements PermissionChecker {
  async check(_kind: PermissionKind): Promise<PermissionStatus> {
    return "granted";
  }

  async request(_kind: PermissionKind): Promise<PermissionStatus> {
    return "granted";
  }
}

interface PermissionResult {
  status: string;
}

interface AudioPermissions {
  getPermissionsAsync(): Promise<PermissionResult>;
  requestPermissionsAsync(): Promise<PermissionResult>;
}

interface CameraPermissions {
  getCameraPermissionsAsync(): Promise<PermissionResult>;
  requestCameraPermissionsAsync(): Promise<PermissionResult>;
}

function mapExpoStatus(expoStatus: string): PermissionStatus {
  switch (expoStatus) {
    case "granted":
      return "granted";
    case "denied":
      return "denied";
    default:
      return "undetermined";
  }
}

export class ExpoPermissionChecker implements PermissionChecker {
  private _audio: AudioPermissions;
  private _camera: CameraPermissions;

  constructor(audio: AudioPermissions, camera: CameraPermissions) {
    this._audio = audio;
    this._camera = camera;
  }

  async check(kind: PermissionKind): Promise<PermissionStatus> {
    if (kind === "microphone") {
      const { status } = await this._audio.getPermissionsAsync();
      return mapExpoStatus(status);
    }
    const { status } = await this._camera.getCameraPermissionsAsync();
    return mapExpoStatus(status);
  }

  async request(kind: PermissionKind): Promise<PermissionStatus> {
    if (kind === "microphone") {
      const { status } = await this._audio.requestPermissionsAsync();
      return mapExpoStatus(status);
    }
    const { status } = await this._camera.requestCameraPermissionsAsync();
    return mapExpoStatus(status);
  }
}
