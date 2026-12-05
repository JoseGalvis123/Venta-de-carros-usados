import { Router } from 'express';
import type { ComparisonRepository } from './comparison.repository.ts';

export function createComparisonRouter(_comparisons: ComparisonRepository): Router {
  const router = Router();
  return router;
}
