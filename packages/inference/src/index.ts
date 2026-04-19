import type { AnalysisResult } from "@unbundle/domain";
import { createMockAnalysisResult } from "./stub.js";

export { createMockAnalysisResult } from "./stub.js";
export { OnnxInferenceProvider } from "./onnx.js";
export type { OnnxRuntime, OnnxSession } from "./onnx.js";

export interface InferenceProvider {
  analyze(sessionId: string): Promise<AnalysisResult>;
}

export class MockInferenceProvider implements InferenceProvider {
  async analyze(sessionId: string): Promise<AnalysisResult> {
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200));
    return createMockAnalysisResult(sessionId);
  }
}

export class RemoteInferenceProvider implements InferenceProvider {
  private baseUrl: string;
  private token: string;

  constructor(baseUrl: string, token: string) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.token = token;
  }

  async analyze(sessionId: string): Promise<AnalysisResult> {
    const res = await fetch(`${this.baseUrl}/v1/sessions/${sessionId}/analyze`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      throw new Error(`Analysis request failed: ${res.status}`);
    }

    const json = await res.json();
    return json.data as AnalysisResult;
  }
}
