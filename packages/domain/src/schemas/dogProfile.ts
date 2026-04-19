import { z } from "zod";

export const DogProfileSchema = z.object({
  id: z.string().uuid(),
  ownerId: z.string().uuid(),
  name: z.string().min(1).max(100),
  breed: z.string().max(100).optional(),
  approximateAgeMonths: z.number().int().positive().optional(),
  weightKg: z.number().positive().optional(),
  knownConditions: z.array(z.string()).default([]),
  notes: z.string().max(2000).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type DogProfile = z.infer<typeof DogProfileSchema>;

export const CreateDogProfileSchema = DogProfileSchema.omit({
  id: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
});

export type CreateDogProfile = z.infer<typeof CreateDogProfileSchema>;

export const UpdateDogProfileSchema = CreateDogProfileSchema.partial();

export type UpdateDogProfile = z.infer<typeof UpdateDogProfileSchema>;
