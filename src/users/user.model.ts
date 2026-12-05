import { z } from 'zod';

export const UserInput = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().email().max(150),
  phone: z.string().trim().min(7).max(25),
  role: z.enum(['comprador', 'vendedor', 'concesionario']).default('comprador'),
  city: z.string().trim().min(2).max(80),
});

export type UserInput = z.infer<typeof UserInput>;

export type User = UserInput & {
  id: number;
  createdAt: string;
};
