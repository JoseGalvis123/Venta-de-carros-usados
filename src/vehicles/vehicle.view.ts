// Vista de la funcionalidad "vehicles" (Historia H4.1 · Ordenamiento por 3 criterios).
// Cumple Screaming Architecture: importa desde ../shared/algorithms/sort.ts y ./vehicle.api.ts,
// sin depender nunca de src/app.
import { mergeSort, quickSort, type Compare } from '../shared/algorithms/sort.ts';
import { vehicleApi } from './vehicle.api.ts';
import type { Vehicle } from './vehicle.model.ts';

/** Los 3 criterios de ordenamiento solicitados en H4.1. */
export type VehicleSortCriterion = 'price-asc' | 'year-desc' | 'mileage-asc';

/** Algoritmos escritos a mano disponibles para ordenar el inventario. */
export type VehicleSortAlgorithm = 'mergeSort' | 'quickSort';

/**
 * Mapa de comparadores puros para cada uno de los 3 criterios del listado:
 *  1. price-asc:   Precio USD de menor a mayor (ideal para compradores por presupuesto).
 *  2. year-desc:   Año de fabricación de más reciente a más antiguo.
 *  3. mileage-asc: Kilometraje de menor a mayor desgaste.
 */
const VEHICLE_COMPARATORS: Record<VehicleSortCriterion, Compare<Vehicle>> = {
  'price-asc': (a, b) => a.priceUsd - b.priceUsd,
  'year-desc': (a, b) => b.year - a.year,
  'mileage-asc': (a, b) => a.mileageKm - b.mileageKm,
};

/**
 * Ordena una lista de vehículos sin mutar el arreglo original, delegando en
 * mergeSort (O(n log n) estable) o quickSort (O(n log n) promedio) escritos a mano.
 */
export function sortVehicles(
  vehicles: readonly Vehicle[],
  criterion: VehicleSortCriterion,
  algorithm: VehicleSortAlgorithm = 'mergeSort',
): Vehicle[] {
  const compare = VEHICLE_COMPARATORS[criterion];
  return algorithm === 'quickSort'
    ? quickSort(vehicles, compare)
    : mergeSort(vehicles, compare);
}

/** Formatea un resumen textual de un vehículo (usado por vistas y pruebas). */
export function renderVehicleSummary(vehicle: Vehicle): string {
  return `${vehicle.brand} ${vehicle.model} (${vehicle.year}) - $${vehicle.priceUsd}`;
}

/**
 * Inicializa la sección de inventario de vehículos en el DOM y conecta
 * el selector de los 3 criterios de ordenamiento en tiempo real.
 */
export function startVehicleView(): void {
  const listEl = document.getElementById('vehicle-list');
  const countEl = document.getElementById('vehicle-count');
  const errorEl = document.getElementById('vehicle-error');
  const sortSelect = document.getElementById('vehicle-sort-criterion') as HTMLSelectElement | null;
  const algoSelect = document.getElementById('vehicle-sort-algorithm') as HTMLSelectElement | null;

  // Si la vista no está montada en el HTML actual, salimos sin lanzar error
  if (!listEl || !sortSelect || !algoSelect) return;

  let cachedVehicles: Vehicle[] = [];

  // Renderiza los elementos <li> usando createElement y textContent (previene XSS)
  const renderList = () => {
    const criterion = sortSelect.value as VehicleSortCriterion;
    const algorithm = algoSelect.value as VehicleSortAlgorithm;
    const sorted = sortVehicles(cachedVehicles, criterion, algorithm);

    listEl.replaceChildren();
    if (countEl) {
      countEl.textContent = `(${sorted.length})`;
    }

    // Mostramos los primeros 25 resultados ordenados para mantener la UI ágil y legible
    for (const v of sorted.slice(0, 25)) {
      const li = document.createElement('li');
      li.className = 'task-item';

      const mainText = document.createElement('span');
      mainText.textContent = `${v.brand} ${v.model} (${v.year}) · $${v.priceUsd.toLocaleString('en-US')} · ${v.mileageKm.toLocaleString('es-VE')} km · ${v.city}`;

      li.appendChild(mainText);
      listEl.appendChild(li);
    }
  };

  // Reordena inmediatamente al cambiar cualquiera de los 3 criterios o el algoritmo
  sortSelect.addEventListener('change', renderList);
  algoSelect.addEventListener('change', renderList);

  // Carga el inventario real desde GET /api/vehicles
  void vehicleApi
    .list()
    .then((vehicles) => {
      cachedVehicles = vehicles;
      if (errorEl) errorEl.textContent = '';
      renderList();
    })
    .catch(() => {
      if (errorEl) {
        errorEl.textContent = 'No se pudo cargar el inventario de vehículos desde la API.';
      }
    });
}