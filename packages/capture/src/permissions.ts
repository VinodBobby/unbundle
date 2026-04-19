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
