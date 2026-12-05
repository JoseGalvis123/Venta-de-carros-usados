import type { Pool } from '../shared/db.ts';
import type { User } from './user.model.ts';

export function createUserRepository(pool: Pool) {
  return {
    async ping(): Promise<boolean> {
      const { rows } = await pool.query<{ ok: number }>('SELECT 1 AS ok');
      return rows[0]?.ok === 1;
    },
  };
}

export type VehicleUserRepository = ReturnType<typeof createUserRepository>;
export type UserList = User[];
