import { useState, useCallback, useRef, useEffect } from "react";
import { CaptureSession, type CaptureState } from "@unbundle/capture";
import { MockInferenceProvider } from "@unbundle/inference";
import type { AnalysisResult } from "@unbundle/domain";

const inference = new MockInferenceProvider();

export function useAnalysisSession() {
  const sessionRef = useRef(new CaptureSession("audio-only"));
  const [state, setState] = useState<CaptureState>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  const start = useCallback(() => {
    const session = sessionRef.current;
    setResult(null);
    session.start();
    session.permissionsGranted();
    session.record();

    timerRef.current = setInterval(() => {
      setElapsedMs(session.elapsedMs);
    }, 100);
  }, []);

  const stop = useCallback(async () => {
    const session = sessionRef.current;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setElapsedMs(session.elapsedMs);
    session.stop();

    try {
      const analysisResult = await inference.analyze(session.toString());
      setResult(analysisResult);
      session.complete();
    } catch {
      session.fail("Analysis failed");
    }
  }, []);

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    sessionRef.current.cancel();
    setElapsedMs(0);
    setResult(null);
  }, []);

  return { state, start, stop, cancel, elapsedMs, result };
}
