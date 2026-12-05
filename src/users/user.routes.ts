import { Router } from 'express';
import type { VehicleUserRepository } from './user.repository.ts';

export function createUserRouter(_users: VehicleUserRepository): Router {
  const router = Router();
  return router;
}
