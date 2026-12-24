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
      li.dataset.vehicleId = String(v.id);

      const mainText = document.createElement('span');
      mainText.textContent = `${v.brand} ${v.model} (${v.year}) · $${v.priceUsd.toLocaleString('en-US')} · ${v.mileageKm.toLocaleString('es-VE')} km · ${v.city}`;
      
      // Habilita el arrastrado nativo HTML5 sobre el <li> de cada vehículo (interacción 3: origen).
      li.draggable = true;

      // Se ejecuta al iniciar el arrastre de la tarjeta desde el catálogo.
      li.addEventListener('dragstart', (event) => {
        // Guarda el ID del vehículo como texto plano para identificarlo al soltarlo.
        event.dataTransfer?.setData('text/plain', String(v.id));
        // Guarda el resumen legible (marca, modelo, año, precio) para mostrarlo en el comparador.
        event.dataTransfer?.setData('application/x-vehicle-summary', renderVehicleSummary(v));
        // Agrega una clase visual opcional mientras la tarjeta está siendo arrastrada.
        li.classList.add('is-dragging');
      });

      // Se ejecuta al finalizar el arrastre (haya caído en la zona destino o se haya cancelado).
      li.addEventListener('dragend', () => {
        // Limpia la clase visual para devolver la tarjeta a su estado normal.
        li.classList.remove('is-dragging');
      });

      // Inserta el texto principal dentro del elemento de lista <li>.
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
  const loadVehicles = () => {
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
};

loadVehicles();

    // Historia H10.4 · Carga y renderiza en el DOM el reporte SQL relacional (INNER JOIN + GROUP BY).
  // 1. Referenciamos los elementos HTML creados en index.html para la tabla, su barra de estado y el botón.
  const reportBody = document.getElementById('seller-report-body');
  const reportStatus = document.getElementById('seller-report-status');
  const refreshReportBtn = document.getElementById('refresh-seller-report');

  // Carga de forma segura el reporte SQL de vendedores según el rol de la sesión activa.
  const loadSellerReport = () => {
  // Evita fallos en vistas parciales o pruebas donde el cuerpo de la tabla aún no existe.
  if (!reportBody) return;

  // Lee el usuario persistido en localStorage para evaluar permisos antes de tocar la API.
  const rawUser = localStorage.getItem('autoselect_user');
  const parsedUser = rawUser ? (JSON.parse(rawUser) as { role?: string }) : null;
  const role = parsedUser?.role?.toLowerCase();

  // Corta la petición para COMPRADOR (o sesión sin rol autorizado) y evita el 401 en consola.
  if (role !== 'admin' && role !== 'seller') {
    reportBody.replaceChildren();
    if (reportStatus) {
      reportStatus.textContent = 'Reporte de vendedores disponible para roles vendedor o administrador.';
    }
    return;
  }

  // Dispara GET /api/vehicles/reports/sellers solo cuando el usuario tiene permiso.
  void vehicleApi
    .getSellerReport()
    .then((rows) => {
      // Limpia filas anteriores antes de pintar los datos actualizados desde PostgreSQL.
      reportBody.replaceChildren();

      // Actualiza la barra de estado indicando cuántos vendedores devolvió la consulta GROUP BY.
      if (reportStatus) {
        reportStatus.textContent = `Consulta SQL (INNER JOIN users + vehicles · GROUP BY): ${rows.length} vendedores`;
      }

      // Por cada vendedor agrupado, crea una fila <tr> y 7 celdas <td> con sus métricas.
      for (const row of rows) {
        const tr = document.createElement('tr');
        const cells = [
          row.sellerName,
          row.sellerRole,
          row.sellerCity,
          String(row.totalVehicles),
          String(row.availableVehicles),
          // Formatea los montos monetarios en dólares con 2 decimales (ej. $18,500.00).
          `$${row.averagePriceUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          `$${row.totalInventoryValueUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
        ];

        for (const text of cells) {
          const td = document.createElement('td');
          // Usa textContent (nunca innerHTML) para prevenir inyección XSS con nombres de vendedores.
          td.textContent = text;
          td.style.padding = '0.45rem 0.5rem';
          tr.appendChild(td);
        }

        reportBody.appendChild(tr);
      }
    })
    .catch(() => {
      // Si el backend o PostgreSQL no responden, informa en la barra de estado sin romper la página.
      if (reportStatus) {
        reportStatus.textContent = 'No se pudo cargar el reporte agregado de vendedores.';
      }
    });
};

  // 3. Conectamos el botón "Actualizar reporte" y ejecutamos la primera carga al abrir la aplicación.
  refreshReportBtn?.addEventListener('click', loadSellerReport);
  loadSellerReport();
  // Referencia opcional al contenedor donde el usuario soltará vehículos para comparar.
    const dropZoneEl = document.getElementById('vehicle-drop-zone');
    // Referencia opcional a la lista <ul> donde se acumulan los vehículos soltados.
    const droppedListEl = document.getElementById('vehicle-dropped-list');
    // Conjunto en memoria para evitar insertar el mismo ID dos veces en el comparador.
    const droppedIds = new Set<string>();

    // Manejador global de teclado para los atajos "/" (enfocar buscador) y "Escape" (limpiar).
    const handleKeyDown = (event: KeyboardEvent) => {
      // Identifica el elemento que actualmente tiene el foco o originó la tecla.
      const target = event.target as HTMLElement | null;
      // Comprueba si el usuario ya está escribiendo dentro de un control de formulario.
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      // Interacción 1: al pulsar "/" fuera de un campo editable, enfoca y selecciona #vehicle-search.
      if (event.key === '/' && !isTyping && searchInput) {
        // Evita que el carácter "/" se escriba dentro del input al recibir el foco.
        event.preventDefault();
        searchInput.focus();
        searchInput.select();
        // Informa en la barra de estado que el atajo quedó activo.
        if (statusEl) {
          statusEl.textContent = 'Atajo (/): buscador enfocado. Escribe para filtrar o pulsa Esc para limpiar.';
        }
        return;
      }

      // Interacción 2: al pulsar "Escape", limpia los filtros activos y restaura el catálogo.
      if (event.key === 'Escape') {
        let cleared = false;
        // Borra la búsqueda textual si tenía contenido.
        if (searchInput && searchInput.value !== '') {
          searchInput.value = '';
          cleared = true;
        }
        // Borra el campo de búsqueda binaria por precio si tenía contenido.
        if (binaryPriceInput && binaryPriceInput.value !== '') {
          binaryPriceInput.value = '';
          cleared = true;
        }
        // Saca el foco del buscador para devolver el control al teclado global.
        if (searchInput && document.activeElement === searchInput) {
          searchInput.blur();
        }
        // Re-renderiza la lista completa desde la caché en memoria.
        renderList();
        // Añade un aviso breve si efectivamente se limpió algún filtro.
        if (cleared && statusEl) {
          statusEl.textContent = `${statusEl.textContent ?? ''} · Filtros limpiados con Escape.`;
        }
      }
    };

    // Registra el listener de teclado una sola vez al inicializar la vista.
    document.addEventListener('keydown', handleKeyDown);

    // --- H6.3 · Periférico real: Geolocalización Web API (navigator.geolocation) ---

    // Obtiene el botón de ubicación desde el DOM para enlazar su evento click.
    const locateBtn = document.getElementById('vehicle-locate-btn') as HTMLButtonElement | null;
    // Obtiene el span de estado donde se informará el resultado o error de ubicación.
    const geoStatusEl = document.getElementById('vehicle-geo-status');

    // Ciudades base en Venezuela para asociar las coordenadas GPS a una zona del inventario.
    const referenceCities = [
      { name: 'Caracas', lat: 10.4806, lon: -66.9036 },
      { name: 'Valencia', lat: 10.1621, lon: -68.0077 },
      { name: 'Maracaibo', lat: 10.6427, lon: -71.6125 },
      { name: 'Barquisimeto', lat: 10.0647, lon: -69.357 },
      { name: 'Mérida', lat: 8.5897, lon: -71.1561 },
      { name: 'Lechería', lat: 10.1945, lon: -64.6922 },
    ];

    // Calcula la distancia en kilómetros entre dos puntos geográficos (fórmula de Haversine).
    const distanceKm = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
      // Convierte grados sexagesimales a radianes para las funciones trigonométricas.
      const toRad = (deg: number) => (deg * Math.PI) / 180;
      // Radio medio aproximado de la Tierra en kilómetros.
      const earthRadiusKm = 6371;
      // Diferencias angulares de latitud y longitud.
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      // Componente intermedio de Haversine considerando la curvatura terrestre.
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
      // Devuelve la distancia final en kilómetros.
      return 2 * earthRadiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    // Escucha el clic del usuario para solicitar el periférico de ubicación del equipo/teléfono.
    locateBtn?.addEventListener('click', () => {
      // Guardia defensiva: verifica si el navegador expone la API de geolocalización.
      if (!('geolocation' in navigator)) {
        if (geoStatusEl) {
          geoStatusEl.textContent = 'Geolocalización no disponible en este navegador.';
        }
        return;
      }

      // Avisa en pantalla mientras el sistema operativo o navegador pide permiso.
      if (geoStatusEl) {
        geoStatusEl.textContent = 'Solicitando permiso de ubicación...';
      }

      // Solicita una lectura actual de coordenadas (éxito, error y opciones de precisión).
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // Extrae latitud y longitud devueltas por el sensor/proveedor de ubicación.
          const { latitude, longitude } = position.coords;

          // Guardia de tipos estricta (evita errores de noUncheckedIndexedAccess sin usar "!").
          const firstCity = referenceCities[0];
          if (!firstCity) return;

          // Inicializa la comparación con la primera ciudad de referencia.
          let nearest = firstCity;
          let bestDist = distanceKm(latitude, longitude, nearest.lat, nearest.lon);

          // Recorre el resto de ciudades para quedarse con la más cercana.
          for (const city of referenceCities.slice(1)) {
            const dist = distanceKm(latitude, longitude, city.lat, city.lon);
            if (dist < bestDist) {
              bestDist = dist;
              nearest = city;
            }
          }

          // Aplica el nombre de la ciudad cercana al buscador y re-renderiza la caché en memoria.
          if (searchInput) {
            searchInput.value = nearest.name;
            renderList();
          }

          // Muestra coordenadas redondeadas, ciudad detectada y distancia estimada.
          if (geoStatusEl) {
            geoStatusEl.textContent = `Ubicación: ${latitude.toFixed(4)}, ${longitude.toFixed(4)} · Zona más cercana: ${nearest.name} (~${Math.round(bestDist)} km)`;
          }
        },
        (err) => {
          // Maneja rechazo de permiso, agotamiento de tiempo o contexto no seguro (sin HTTPS).
          if (geoStatusEl) {
            geoStatusEl.textContent = `No se pudo obtener ubicación (${err.message}). Puedes filtrar manualmente.`;
          }
        },
        // Alta precisión, límite de espera de 10 s y caché de lectura de 60 s.
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
      );
    });

    // Interacción 3 (destino): configura el comportamiento de soltar tarjetas sobre #vehicle-drop-zone.
    if (dropZoneEl) {
      // Necesario en HTML5 Drag & Drop: preventDefault() habilita que el elemento acepte "drop".
      dropZoneEl.addEventListener('dragover', (event) => {
        event.preventDefault();
        // Resalta visualmente la caja mientras el cursor está encima.
        dropZoneEl.classList.add('is-drag-over');
      });

      // Quita el resaltado visual si el usuario sale de la zona sin soltar.
      dropZoneEl.addEventListener('dragleave', () => {
        dropZoneEl.classList.remove('is-drag-over');
      });

      // Se dispara al soltar la tarjeta sobre la zona de comparación.
      dropZoneEl.addEventListener('drop', (event) => {
        event.preventDefault();
        dropZoneEl.classList.remove('is-drag-over');

        // Recupera el ID y el resumen guardados en dragstart.
        const vehicleId = event.dataTransfer?.getData('text/plain') ?? '';
        const summary = event.dataTransfer?.getData('application/x-vehicle-summary') ?? '';
        // Si no llegó un ID válido, aborta sin alterar la lista.
        if (!vehicleId) return;

        // Agrega el vehículo a la lista destino solo si aún no estaba registrado.
        if (droppedListEl && !droppedIds.has(vehicleId)) {
          droppedIds.add(vehicleId);
          const item = document.createElement('li');
          // Usa textContent (no innerHTML) para mantener la protección XSS del resto de la vista.
          item.textContent = summary || `Vehículo #${vehicleId}`;
          droppedListEl.appendChild(item);
        }

        // Actualiza el mensaje de estado para confirmar la acción al usuario.
        if (statusEl) {
          statusEl.textContent = `Drag & Drop: vehículo ${summary || `#${vehicleId}`} agregado a la zona de comparación.`;
        }
      });
    }
    const handleVehiclesChanged = () => {
    loadVehicles();
    loadSellerReport();
  };

  window.addEventListener('autoselect:vehicles-changed', handleVehiclesChanged);
}