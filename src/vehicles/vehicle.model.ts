import { z } from 'zod';

export const VehicleInput = z.object({
  brand: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(80),
  year: z.number().int().min(1950).max(new Date().getFullYear() + 1),
  priceUsd: z.number().positive(),
  mileageKm: z.number().int().min(0),
  transmission: z.enum(['automatica', 'sincronica']),
  fuelType: z.enum(['gasolina', 'diesel', 'hibrido', 'electrico']),
  city: z.string().trim().min(1).max(80),
  color: z.string().trim().min(1).max(40),
  description: z.string().trim().max(1000).default(''),
  sellerId: z.number().int().positive(),
});

export type VehicleInput = z.infer<typeof VehicleInput>;

export type Vehicle = VehicleInput & {
  id: number;
  status: 'disponible' | 'reservado' | 'vendido';
  createdAt: string;
};
