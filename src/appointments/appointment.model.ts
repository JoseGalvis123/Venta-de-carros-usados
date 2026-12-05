import { z } from 'zod';

export const AppointmentInput = z.object({
  vehicleId: z.number().int().positive(),
  buyerId: z.number().int().positive(),
  scheduledAt: z.string().datetime(),
  location: z.string().trim().min(3).max(160),
  notes: z.string().trim().max(500).default(''),
});

export type AppointmentInput = z.infer<typeof AppointmentInput>;

export type Appointment = AppointmentInput & {
  id: number;
  status: 'pendiente' | 'confirmada' | 'cancelada' | 'completada';
  createdAt: string;
};
