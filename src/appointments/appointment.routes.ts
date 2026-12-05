import { Router } from 'express';
import type { AppointmentRepository } from './appointment.repository.ts';

export function createAppointmentRouter(_appointments: AppointmentRepository): Router {
  const router = Router();
  return router;
}
