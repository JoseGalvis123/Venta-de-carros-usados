import type { Vehicle } from './vehicle.model.ts';

export function renderVehicleSummary(vehicle: Vehicle): string {
  return `${vehicle.brand} ${vehicle.model} (${vehicle.year}) - $${vehicle.priceUsd}`;
}
