import type { Pool } from '../shared/db.ts';
import type { Comparison } from './comparison.model.ts';

export function createComparisonRepository(pool: Pool) {
  return {
    async ping(): Promise<boolean> {
      const { rows } = await pool.query<{ ok: number }>('SELECT 1 AS ok');
      return rows[0]?.ok === 1;
    },
  };
}

export type ComparisonRepository = ReturnType<typeof createComparisonRepository>;
export type ComparisonList = Comparison[];
