import type { Comparison } from './comparison.model.ts';

export function renderComparisonBadge(comparison: Comparison): string {
  return `${comparison.title} (${comparison.vehicleIds.length} vehículos)`;
}
