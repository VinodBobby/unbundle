import type { AnalysisResult } from "@unbundle/domain";
import type { InferenceProvider } from "./index.js";
import { createMockAnalysisResult } from "./stub.js";

export interface OnnxRuntime {
  createSession(modelPath: string): Promise<OnnxSession>;
}

export interface OnnxSession {
  run(feeds: Record<string, Float32Array>): Promise<Record<string, Float32Array>>;
  release(): void;
}

export class OnnxInferenceProvider implements InferenceProvider {
  private _runtime: OnnxRuntime;
  private _modelPath: string;
  private _session: OnnxSession | null = null;

  constructor(runtime: OnnxRuntime, modelPath: string) {
    this._runtime = runtime;
    this._modelPath = modelPath;
  }

  async loadModel(): Promise<void> {
    if (this._session) return;
    this._session = await this._runtime.createSession(this._modelPath);
  }

  async analyze(sessionId: string): Promise<AnalysisResult> {
    // Until a real model is trained and bundled, fall back to mock results.
    // The ONNX session loading path is exercised but inference output is stubbed.
    if (this._session) {
      try {
        const dummyInput = new Float32Array(16000);
        await this._session.run({ audio_input: dummyInput });
      } catch {
        // Model not yet available — fall through to mock
      }
    }
    return createMockAnalysisResult(sessionId);
  }

  async release(): Promise<void> {
    this._session?.release();
    this._session = null;
  }
}
