import type { DogProfile, CreateDogProfile, UpdateDogProfile } from "@unbundle/domain";
import type { UnbundleClient } from "../client.js";

export function listDogProfiles(client: UnbundleClient): Promise<DogProfile[]> {
  return client.get<DogProfile[]>("/v1/dog-profiles");
}

export function createDogProfile(
  client: UnbundleClient,
  data: CreateDogProfile,
): Promise<DogProfile> {
  return client.post<DogProfile>("/v1/dog-profiles", data);
}

export function updateDogProfile(
  client: UnbundleClient,
  id: string,
  data: UpdateDogProfile,
): Promise<DogProfile> {
  return client.patch<DogProfile>(`/v1/dog-profiles/${id}`, data);
}
