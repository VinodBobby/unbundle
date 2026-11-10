import { describe, expect, it } from "vitest";
import { CaptureSession } from "../session.js";

function recorded(session: CaptureSession): void {
  session.start();
  session.permissionsGranted();
  session.record();
}

describe("CaptureSession", () => {
  it("cannot start straight from an error", () => {
    const session = new CaptureSession();
    session.start();
    session.permissionsDenied("denied");
    expect(() => session.start()).toThrow(/Invalid transition/);
  });

  it("starts again after reset from an error or a completed capture", () => {
    const failed = new CaptureSession();
    recorded(failed);
    failed.stop();
    failed.fail("Analysis failed");
    failed.reset();
    expect(() => failed.start()).not.toThrow();
    expect(failed.state).toBe("requesting-permissions");
    expect(failed.errorMessage).toBeNull();

    const done = new CaptureSession();
    recorded(done);
    done.stop();
    done.complete();
    done.reset();
    expect(() => done.start()).not.toThrow();
  });

  it("leaves an idle session idle on reset", () => {
    const session = new CaptureSession();
    session.reset();
    expect(session.state).toBe("idle");
  });

  it("sets the capture mode before recording but not during it", () => {
    const session = new CaptureSession("audio-only");
    session.start();
    session.setCaptureMode("audio-video");
    session.permissionsGranted();
    expect(session.captureMode).toBe("audio-video");
    session.record();
    expect(() => session.setCaptureMode("audio-only")).toThrow(/while recording/);
    expect(session.captureMode).toBe("audio-video");
  });
});
