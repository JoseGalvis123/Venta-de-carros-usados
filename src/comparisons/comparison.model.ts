import { z } from 'zod';

export const ComparisonInput = z.object({
  title: z.string().trim().min(1).max(120),
  userId: z.number().int().positive(),
  vehicleIds: z.array(z.number().int().positive()).min(2).max(3),
});

export type ComparisonInput = z.infer<typeof ComparisonInput>;

export type Comparison = {
  id: number;
  title: string;
  userId: number;
  vehicleIds: number[];
  createdAt: string;
};
