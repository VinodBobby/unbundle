import type { Session, CreateSession, AnalysisResult, Feedback } from "@unbundle/domain";
import type { UnbundleClient } from "../client.js";

export function listSessions(
  client: UnbundleClient,
  params?: { dogProfileId?: string; limit?: number; offset?: number },
): Promise<Session[]> {
  const query = new URLSearchParams();
  if (params?.dogProfileId) query.set("dogProfileId", params.dogProfileId);
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.offset) query.set("offset", String(params.offset));
  const qs = query.toString();
  return client.get<Session[]>(`/v1/sessions${qs ? `?${qs}` : ""}`);
}

export function getSession(client: UnbundleClient, id: string): Promise<Session> {
  return client.get<Session>(`/v1/sessions/${id}`);
}

export function createSession(client: UnbundleClient, data: CreateSession): Promise<Session> {
  return client.post<Session>("/v1/sessions", data);
}

export function endSession(
  client: UnbundleClient,
  id: string,
): Promise<Session> {
  return client.patch<Session>(`/v1/sessions/${id}`, {
    status: "complete",
    endedAt: new Date().toISOString(),
  });
}

export function uploadClip(
  client: UnbundleClient,
  sessionId: string,
  file: Blob,
  filename: string,
): Promise<{ clipId: string; storageKey: string }> {
  const form = new FormData();
  form.append("file", file, filename);
  return client.post<{ clipId: string; storageKey: string }>(
    `/v1/sessions/${sessionId}/clips`,
    form,
  );
}

export function analyzeSession(
  client: UnbundleClient,
  sessionId: string,
): Promise<AnalysisResult> {
  return client.post<AnalysisResult>(`/v1/sessions/${sessionId}/analyze`);
}

export function getAnalysis(
  client: UnbundleClient,
  sessionId: string,
): Promise<AnalysisResult> {
  return client.get<AnalysisResult>(`/v1/sessions/${sessionId}/analysis`);
}

export function submitFeedback(
  client: UnbundleClient,
  sessionId: string,
  data: Omit<Feedback, "sessionId">,
): Promise<{ ok: boolean }> {
  return client.post<{ ok: boolean }>(`/v1/sessions/${sessionId}/feedback`, data);
}
