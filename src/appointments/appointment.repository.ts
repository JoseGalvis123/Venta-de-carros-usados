import type { Pool } from '../shared/db.ts';
import type { Appointment } from './appointment.model.ts';

export function createAppointmentRepository(pool: Pool) {
  return {
    async ping(): Promise<boolean> {
      const { rows } = await pool.query<{ ok: number }>('SELECT 1 AS ok');
      return rows[0]?.ok === 1;
    },
  };
}

export type AppointmentRepository = ReturnType<typeof createAppointmentRepository>;
export type AppointmentList = Appointment[];
