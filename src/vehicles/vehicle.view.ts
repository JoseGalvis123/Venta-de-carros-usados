// Vista de la funcionalidad "vehicles" (H4.1 Ordenamiento + H4.2 Búsqueda binaria y por texto).
// Cumple Screaming Architecture: importa desde ../shared/algorithms/* y ./vehicle.api.ts,
// sin depender nunca de src/app (src/app/web/main.ts es quien invoca startVehicleView).
import { binarySearch, filterByText } from '../shared/algorithms/search.ts';
import { mergeSort, quickSort, type Compare } from '../shared/algorithms/sort.ts';
import { vehicleApi } from './vehicle.api.ts';
import type { Vehicle } from './vehicle.model.ts';

/** Los 3 criterios de ordenamiento solicitados en H4.1. */
export type VehicleSortCriterion = 'price-asc' | 'year-desc' | 'mileage-asc';

/** Algoritmos escritos a mano disponibles para ordenar el inventario. */
export type VehicleSortAlgorithm = 'mergeSort' | 'quickSort';

/**
 * Mapa de funciones comparadoras puras para cada uno de los 3 criterios del listado:
 *  1. price-asc:   Precio USD de menor a mayor (a - b).
 *  2. year-desc:   Año de fabricación de más reciente a más antiguo (b - a).
 *  3. mileage-asc: Kilometraje de menor a mayor desgaste (a - b).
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
 * Inicializa la sección de inventario de vehículos en el DOM y conecta:
 *  - H4.1: Selector de los 3 criterios de ordenamiento y algoritmo (Mergesort / Quicksort).
 *  - H4.2: Búsqueda por texto en tiempo real mientras el usuario escribe + búsqueda binaria por precio.
 */
export function startVehicleView(): void {
  const listEl = document.getElementById('vehicle-list');
  const countEl = document.getElementById('vehicle-count');
  const errorEl = document.getElementById('vehicle-error');
  const statusEl = document.getElementById('vehicle-search-status');
  const searchInput = document.getElementById('vehicle-search') as HTMLInputElement | null;
  const binaryPriceInput = document.getElementById('vehicle-binary-price') as HTMLInputElement | null;
  const sortSelect = document.getElementById('vehicle-sort-criterion') as HTMLSelectElement | null;
  const algoSelect = document.getElementById('vehicle-sort-algorithm') as HTMLSelectElement | null;

  // Guardia defensiva: si los elementos no existen en el DOM actual, salimos limpiamente
  if (!listEl || !sortSelect || !algoSelect) return;

  // Caché en memoria con todos los vehículos cargados desde PostgreSQL (GET /api/vehicles).
  // Mantener los datos en memoria evita hacer una petición HTTP en cada tecla presionada,
  // logrando que el filtrado y ordenamiento respondan en < 1 ms en el navegador.
  let cachedVehicles: Vehicle[] = [];

  /**
   * Flujo principal de filtrado + ordenamiento + renderizado seguro en el DOM:
   *  Paso 1: Filtra por texto en tiempo real con `filterByText` (H4.2).
   *  Paso 2: Ordena los resultados filtrados con `mergeSort` o `quickSort` (H4.1).
   *  Paso 3: Mide el tiempo exacto con `performance.now()` y actualiza la lista.
   */
  const renderList = () => {
    const start = performance.now();

    // Paso 1: Filtrado textual multi-campo mientras el usuario escribe
    const query = searchInput?.value ?? '';
    const filtered = filterByText(
      cachedVehicles,
      query,
      (v) => `${v.brand} ${v.model} ${v.year} ${v.city} ${v.transmission} ${v.fuelType}`,
    );

    // Paso 2: Ordenamiento sobre el subconjunto ya filtrado (más rápido que ordenar todo primero)
    const criterion = sortSelect.value as VehicleSortCriterion;
    const algorithm = algoSelect.value as VehicleSortAlgorithm;
    const sorted = sortVehicles(filtered, criterion, algorithm);

    const elapsedMs = (performance.now() - start).toFixed(2);

    // Paso 3: Actualización segura del DOM (createElement + textContent evita inyección XSS)
    listEl.replaceChildren();
    if (countEl) {
      countEl.textContent = `(${sorted.length})`;
    }
    if (statusEl) {
      statusEl.textContent = `Mostrando ${Math.min(sorted.length, 25)} de ${sorted.length} resultados · Tiempo de búsqueda y ordenamiento: ${elapsedMs} ms`;
    }

    // Paginación visual de los primeros 25 registros para no saturar el árbol DOM del navegador
    for (const v of sorted.slice(0, 25)) {
      const li = document.createElement('li');
      li.className = 'task-item';

      const mainText = document.createElement('span');
      mainText.textContent = `${v.brand} ${v.model} (${v.year}) · $${v.priceUsd.toLocaleString('en-US')} · ${v.mileageKm.toLocaleString('es-VE')} km · ${v.city}`;

      li.appendChild(mainText);
      listEl.appendChild(li);
    }
  };

  /**
   * Flujo de búsqueda exacta mediante Búsqueda Binaria O(log n) (H4.2):
   *  1. Valida que el precio ingresado sea un número positivo.
   *  2. Ordena el inventario ascendentemente por precio usando `mergeSort` (precondición obligatoria).
   *  3. Ejecuta `binarySearch` pasando un objeto sonda `{ priceUsd: targetPrice }` y el comparador
   *     `price-asc` para encontrar el índice exacto en tiempo logarítmico.
   */
  const runBinaryPriceLookup = () => {
    if (!binaryPriceInput || !statusEl) return;
    const rawValue = binaryPriceInput.value.trim();

    // Si el usuario borra el precio exacto, restauramos el listado normal
    if (rawValue === '') {
      renderList();
      return;
    }

    const targetPrice = Number(rawValue);
    if (Number.isNaN(targetPrice) || targetPrice <= 0) {
      statusEl.textContent = 'Ingresa un precio numérico positivo para buscar con búsqueda binaria.';
      return;
    }

    // Precondición de binarySearch: el arreglo debe estar ordenado por el mismo comparador (precio)
    const byPriceAsc = mergeSort(cachedVehicles, VEHICLE_COMPARATORS['price-asc']);
    const probe = { priceUsd: targetPrice } as Vehicle;

    const start = performance.now();
    const index = binarySearch(byPriceAsc, probe, VEHICLE_COMPARATORS['price-asc']);
    const elapsedMs = (performance.now() - start).toFixed(3);

    listEl.replaceChildren();
    if (index === -1) {
      if (countEl) countEl.textContent = '(0)';
      statusEl.textContent = `Búsqueda binaria O(log n): sin coincidencia exacta para $${targetPrice.toLocaleString('en-US')} (${elapsedMs} ms).`;
      return;
    }

    const found = byPriceAsc[index] as Vehicle;
    if (countEl) countEl.textContent = '(1)';
    statusEl.textContent = `Búsqueda binaria O(log n): encontrado en índice #${index} en ${elapsedMs} ms.`;

    const li = document.createElement('li');
    li.className = 'task-item';
    const mainText = document.createElement('span');
    mainText.textContent = `[Coincidencia exacta] ${found.brand} ${found.model} (${found.year}) · $${found.priceUsd.toLocaleString('en-US')} · ${found.mileageKm.toLocaleString('es-VE')} km · ${found.city}`;
    li.appendChild(mainText);
    listEl.appendChild(li);
  };

  // Escuchamos el evento `input` para filtrar/buscar en cada pulsación de tecla en tiempo real
  searchInput?.addEventListener('input', renderList);
  binaryPriceInput?.addEventListener('input', runBinaryPriceLookup);
  sortSelect.addEventListener('change', renderList);
  algoSelect.addEventListener('change', renderList);

  // Carga inicial desde la API REST al montar la vista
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

    // Historia H10.4 · Carga y renderiza en el DOM el reporte SQL relacional (INNER JOIN + GROUP BY).
  // 1. Referenciamos los elementos HTML creados en index.html para la tabla, su barra de estado y el botón.
  const reportBody = document.getElementById('seller-report-body');
  const reportStatus = document.getElementById('seller-report-status');
  const refreshReportBtn = document.getElementById('refresh-seller-report');

  // 2. Función que consulta GET /api/vehicles/reports/sellers y construye las filas <tr> en pantalla.
  const loadSellerReport = () => {
    // Si la tabla no existe en el DOM (por ejemplo, en un entorno de prueba parcial), salimos sin error.
    if (!reportBody) return;

    void vehicleApi
      .getSellerReport()
      .then((rows) => {
        // Limpiamos filas anteriores antes de pintar los datos actualizados desde PostgreSQL.
        reportBody.replaceChildren();

        // Actualizamos la barra de estado indicando cuántos vendedores devolvió la consulta GROUP BY.
        if (reportStatus) {
          reportStatus.textContent = `Consulta SQL (INNER JOIN users + vehicles · GROUP BY): ${rows.length} vendedores con inventario activo.`;
        }

        // Por cada vendedor agrupado, creamos una fila <tr> y 7 celdas <td> con sus métricas.
        for (const row of rows) {
          const tr = document.createElement('tr');
          const cells = [
            row.sellerName,
            row.sellerRole,
            row.sellerCity,
            String(row.totalVehicles),
            String(row.availableVehicles),
            // Formateamos los montos monetarios en dólares con 2 decimales (ej. $18,500.00).
            `$${row.averagePriceUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            `$${row.totalInventoryValueUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          ];

          for (const text of cells) {
            const td = document.createElement('td');
            // Usamos textContent (nunca innerHTML) para prevenir inyección XSS con nombres de vendedores.
            td.textContent = text;
            td.style.padding = '0.45rem 0.5rem';
            tr.appendChild(td);
          }

          reportBody.appendChild(tr);
        }
      })
      .catch(() => {
        // Si el backend o PostgreSQL no responden, informamos en la barra de estado sin romper la página.
        if (reportStatus) {
          reportStatus.textContent = 'No se pudo cargar el reporte agregado de vendedores.';
        }
      });
  };

  // 3. Conectamos el botón "Actualizar reporte" y ejecutamos la primera carga al abrir la aplicación.
  refreshReportBtn?.addEventListener('click', loadSellerReport);
  loadSellerReport();
}