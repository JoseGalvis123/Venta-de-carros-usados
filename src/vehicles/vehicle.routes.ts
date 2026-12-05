import { Router } from 'express';
import type { VehicleRepository } from './vehicle.repository.ts';

export function createVehicleRouter(_vehicles: VehicleRepository): Router {
  const router = Router();
  return router;
}
