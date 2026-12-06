import { z } from 'zod';

/** Datos validados para crear o evaluar una comparativa multicriterio (2 a 4 vehículos). */
export const ComparisonInput = z
  .object({
    title: z.string().trim().min(1, 'El título es obligatorio').max(120),
    userId: z.number().int().positive(),
    vehicleIds: z
      .array(z.number().int().positive())
      .min(2, 'Mínimo 2 vehículos')
      .max(4, 'Máximo 4 vehículos'),
    weightPrice: z.number().int().min(0).max(100).default(40),
    weightYear: z.number().int().min(0).max(100).default(30),
    weightMileage: z.number().int().min(0).max(100).default(30),
  })
  .refine((data) => data.weightPrice + data.weightYear + data.weightMileage === 100, {
    message: 'Los pesos de precio, año y kilometraje deben sumar exactamente 100',
    path: ['weightPrice'],
  });

export type ComparisonInput = z.infer<typeof ComparisonInput>;

/** Entidad Comparison devuelta por la API REST. */
export type Comparison = {
  id: number;
  title: string;
  userId: number;
  vehicleIds: number[];
  weightPrice: number;
  weightYear: number;
  weightMileage: number;
  createdAt: string;
};