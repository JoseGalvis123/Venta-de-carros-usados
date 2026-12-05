import type { Pool } from '../shared/db.ts';
import type { Vehicle } from './vehicle.model.ts';

export function createVehicleRepository(pool: Pool) {
  return {
    async ping(): Promise<boolean> {
      const { rows } = await pool.query<{ ok: number }>('SELECT 1 AS ok');
      return rows[0]?.ok === 1;
    },
  };
}

export type VehicleRepository = ReturnType<typeof createVehicleRepository>;
export type VehicleList = Vehicle[];
