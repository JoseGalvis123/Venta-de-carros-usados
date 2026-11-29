/* ==========================================================================
   AutoSelect VE - Lógica Principal, Catálogo y Comparador Multicriterio
   ========================================================================== */

const TASA_BCV = 928.55; // Referencia visual en Bs.

const VEHICLES = [
  {
    id: "ford-explorer-2010",
    brand: "Ford",
    model: "Explorer Limited 4x4",
    year: 2010,
    km: 232700,
    priceUsd: 10000,
    city: "Caracas - Distrito Capital",
    transmission: "Automática",
    fuel: "Gasolina",
    color: "Marrón Bronce",
    doors: 4,
    bodyType: "Camioneta SUV",
    imageUrl: "img/Ford Explorer 2010/1.png",
    gallery: [
      "img/Ford Explorer 2010/1.png",
      "img/Ford Explorer 2010/2.png",
      "img/Ford Explorer 2010/3.png",
      "img/Ford Explorer 2010/4.png",
      "img/Ford Explorer 2010/5.png",
      "img/Ford Explorer 2010/6.png",
      "img/Ford Explorer 2010/7.png",
      "img/Ford Explorer 2010/8.png",
      "img/Ford Explorer 2010/9.png"
    ],
    description:
      "Camioneta en excelente estado mecánico, tapicería de cuero bien conservada, aire acondicionado dual, cauchos al 80% y mantenimiento al día."
  },
  {
    id: "toyota-corolla-2014",
    brand: "Toyota",
    model: "Corolla XEi Full Equipo",
    year: 2014,
    km: 105673,
    priceUsd: 11500,
    city: "Caracas - El Hatillo",
    transmission: "Automática",
    fuel: "Gasolina",
    color: "Blanco",
    doors: 4,
    bodyType: "Sedán",
    imageUrl: "img/Toyota corolla 2014/1.png",
    gallery: [
      "img/Toyota corolla 2014/1.png",
      "img/Toyota corolla 2014/2.png",
      "img/Toyota corolla 2014/3.png",
      "img/Toyota corolla 2014/4.png",
      "img/Toyota corolla 2014/5.png"
    ],
    description:
      "Único dueño, historial de servicios comprobable, bajo kilometraje para su año, pantalla multimedia y batería nueva."
  },
  {
    id: "honda-civic-2008",
    brand: "Honda",
    model: "Civic Emotion",
    year: 2008,
    km: 294100,
    priceUsd: 8500,
    city: "Caracas - Baruta",
    transmission: "Automática",
    fuel: "Gasolina",
    color: "Negro",
    doors: 4,
    bodyType: "Sedán",
    imageUrl: "img/Honda Civi 2008/1.png",
    gallery: [
      "img/Honda Civi 2008/1.png",
      "img/Honda Civi 2008/2.png",
      "img/Honda Civi 2008/3.png",
      "img/Honda Civi 2008/4.png",
      "img/Honda Civi 2008/5.png"
    ],
    description:
      "Motor i-VTEC impecable, tren delantero recién hecho, consumo eficiente en ciudad y documentación lista para firmar."
  },
  {
    id: "chery-x1-2014",
    brand: "Chery",
    model: "X1 Hatchback",
    year: 2014,
    km: 205000,
    priceUsd: 4500,
    city: "Caracas - Baruta",
    transmission: "Sincrónica",
    fuel: "Gasolina",
    color: "Plata",
    doors: 4,
    bodyType: "Hatchback",
    imageUrl: "img/CHERY X1 2014/1.png",
    gallery: [
      "img/CHERY X1 2014/1.png",
      "img/CHERY X1 2014/2.png",
      "img/CHERY X1 2014/3.png",
      "img/CHERY X1 2014/4.png",
      "img/CHERY X1 2014/5.png",
      "img/CHERY X1 2014/6.png"
    ],
    description:
      "Económico en combustible y repuestos, aire acondicionado enfriando perfecto, ideal para uso diario en ciudad."
  },
  {
    id: "ford-explorer-xlt-2011",
    brand: "Ford",
    model: "Explorer XLT",
    year: 2011,
    km: 173000,
    priceUsd: 11200,
    city: "Maracay - Aragua",
    transmission: "Automática",
    fuel: "Gasolina",
    color: "Blanco",
    doors: 4,
    bodyType: "Camioneta SUV",
    imageUrl: "img/Ford Explorer XLT 2011/1.png",
    gallery: [
      "img/Ford Explorer XLT 2011/1.png",
      "img/Ford Explorer XLT 2011/2.png",
      "img/Ford Explorer XLT 2011/3.png",
      "img/Ford Explorer XLT 2011/4.png",
      "img/Ford Explorer XLT 2011/5.png",
      "img/Ford Explorer XLT 2011/6.png",
      "img/Ford Explorer XLT 2011/7.png",
      "img/Ford Explorer XLT 2011/8.png"
    ],
    description:
      "Tres filas de asientos, cámara de retroceso, sensores de estacionamiento y suspensión en óptimas condiciones."
  },
  {
    id: "toyota-yaris-2012",
    brand: "Toyota",
    model: "Yaris Belta",
    year: 2012,
    km: 148000,
    priceUsd: 11000,
    city: "Valencia - Carabobo",
    transmission: "Automática",
    fuel: "Gasolina",
    color: "Blanco",
    doors: 4,
    bodyType: "Hatchback",
    imageUrl: "img/Toyota Yaris 2012/1.png",
    gallery: [
      "img/Toyota Yaris 2012/1.png",
      "img/Toyota Yaris 2012/2.png",
      "img/Toyota Yaris 2012/3.png",
      "img/Toyota Yaris 2012/4.png",
      "img/Toyota Yaris 2012/5.png",
      "img/Toyota Yaris 2012/6.png",
      "img/Toyota Yaris 2012/7.png"
    ],
    description:
      "Muy confiable y comercial, pintura original, rines de aluminio y juego de llaves completo."
  }
];

/* --- Cálculo de Índice Valor/Uso (0 a 100) --- */
function computeValueScore(vehicle) {
  const priceScore = Math.max(0, Math.min(100, ((22000 - vehicle.priceUsd) / 14000) * 100));
  const yearScore = Math.max(0, Math.min(100, ((vehicle.year - 2005) / 12) * 100));
  const kmScore = Math.max(0, Math.min(100, ((320000 - vehicle.km) / 230000) * 100));
  return Math.round(priceScore * 0.4 + yearScore * 0.3 + kmScore * 0.3);
}

/* --- Renderizado de Fotografía Local Optimizada --- */
function buildVehiclePhoto(vehicle, photoUrl, angleLabel = "Vista Principal", eager = false) {
  const src = encodeURI(photoUrl || vehicle.imageUrl);
  const loadingAttr = eager ? "eager" : "lazy";
  return `
    <img
      src="${src}"
      alt="${vehicle.brand} ${vehicle.model} ${vehicle.year} - ${angleLabel}"
      width="800"
      height="500"
      loading="${loadingAttr}"
      decoding="async"
      style="width: 100%; height: 100%; object-fit: cover;"
    />
  `;
}

/* --- Gestión de Comparador en localStorage (Mejora H1.3) --- */
const COMPARE_STORAGE_KEY = "autoselect_compare_ids";

function getCompareIds() {
  try {
    const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function toggleCompare(vehicleId) {
  let ids = getCompareIds();
  if (ids.includes(vehicleId)) {
    ids = ids.filter((id) => id !== vehicleId);
  } else {
    if (ids.length >= 3) {
      alert("Puedes comparar hasta 3 vehículos a la vez.");
      return;
    }
    ids.push(vehicleId);
  }
  localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(ids));
  updateCompareUI();
}

function clearCompare() {
  localStorage.removeItem(COMPARE_STORAGE_KEY);
  updateCompareUI();
}

function updateCompareUI() {
  const ids = getCompareIds();
  const bar = document.getElementById("compareBar");
  const countEl = document.getElementById("compareCount");

  document.querySelectorAll("[data-compare-btn]").forEach((btn) => {
    const id = btn.getAttribute("data-compare-btn");
    const active = ids.includes(id);
    btn.textContent = active ? "En comparador ✓" : "+ Comparar";
    btn.className = active ? "btn btn-primary" : "btn btn-outline";
  });

  if (bar && countEl) {
    countEl.textContent = `${ids.length} de 3 seleccionados`;
    bar.classList.toggle("active", ids.length > 0);
  }
}

function openComparePanel() {
  const ids = getCompareIds();
  const container = document.getElementById("comparePanelContainer");
  if (!container) {
    window.location.href = "listado.html?comparar=1";
    return;
  }

  const selected = VEHICLES.filter((v) => ids.includes(v.id));
  if (selected.length === 0) {
    container.innerHTML = "";
    return;
  }

  container.innerHTML = `
    <section class="compare-modal" aria-label="Tabla comparativa de vehículos">
      <div class="section-header">
        <h2 class="section-title">Comparador Multicriterio (${selected.length} vehículos)</h2>
        <button type="button" class="btn btn-outline" onclick="document.getElementById('comparePanelContainer').innerHTML=''">Cerrar</button>
      </div>
      <table class="compare-table">
        <thead>
          <tr>
            <th>Criterio</th>
            ${selected.map((v) => `<th>${v.brand} ${v.model}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Índice Valor/Uso</strong></td>
            ${selected.map((v) => `<td><strong>${computeValueScore(v)} / 100 pts</strong></td>`).join("")}
          </tr>
          <tr>
            <td><strong>Precio (US$)</strong></td>
            ${selected.map((v) => `<td>US$ ${v.priceUsd.toLocaleString("es-VE")}</td>`).join("")}
          </tr>
          <tr>
            <td><strong>Año</strong></td>
            ${selected.map((v) => `<td>${v.year}</td>`).join("")}
          </tr>
          <tr>
            <td><strong>Kilometraje</strong></td>
            ${selected.map((v) => `<td>${v.km.toLocaleString("es-VE")} km</td>`).join("")}
          </tr>
          <tr>
            <td><strong>Transmisión</strong></td>
            ${selected.map((v) => `<td>${v.transmission}</td>`).join("")}
          </tr>
          <tr>
            <td><strong>Ubicación</strong></td>
            ${selected.map((v) => `<td>${v.city}</td>`).join("")}
          </tr>
        </tbody>
      </table>
    </section>
  `;
  container.scrollIntoView({ behavior: "smooth" });
}

/* --- Renderizado de Tarjetas --- */
function createVehicleCardHTML(vehicle, index = 0) {
  const score = computeValueScore(vehicle);
  const eager = index < 3;
  return `
    <article class="vehicle-card">
      <a href="detalle.html?id=${vehicle.id}" class="card-media" aria-label="Ver detalles de ${vehicle.brand} ${vehicle.model}">
        <span class="badge-score">Índice ${score}/100</span>
        ${buildVehiclePhoto(vehicle, vehicle.imageUrl, "Vista Principal", eager)}
      </a>
      <div class="card-body">
        <div class="card-price">US$ ${vehicle.priceUsd.toLocaleString("es-VE")}</div>
        <h3 class="card-title">
          <a href="detalle.html?id=${vehicle.id}">${vehicle.brand} ${vehicle.model}</a>
        </h3>
        <p class="card-meta">${vehicle.year} · ${vehicle.km.toLocaleString("es-VE")} km · ${vehicle.transmission}</p>
        <p class="card-meta">${vehicle.city}</p>
        <div class="card-actions">
          <a href="detalle.html?id=${vehicle.id}" class="btn btn-primary">Ver ficha</a>
          <button type="button" class="btn btn-outline" data-compare-btn="${vehicle.id}" onclick="toggleCompare('${vehicle.id}')">+ Comparar</button>
        </div>
      </div>
    </article>
  `;
}

/* --- Inicialización por Página --- */
document.addEventListener("DOMContentLoaded", () => {
  const searchForm = document.getElementById("headerSearchForm");
  if (searchForm) {
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = document.getElementById("headerSearchInput").value.trim();
      window.location.href = `listado.html?q=${encodeURIComponent(q)}`;
    });
  }

  // 1. Pantalla Home (index.html)
  const featuredGrid = document.getElementById("featuredVehiclesGrid");
  if (featuredGrid) {
    featuredGrid.innerHTML = VEHICLES.slice(0, 3)
      .map((v, idx) => createVehicleCardHTML(v, idx))
      .join("");
  }

  // 2. Pantalla Listado (listado.html)
  const catalogGrid = document.getElementById("catalogVehiclesGrid");
  if (catalogGrid) {
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q") || "";
    const searchInput = document.getElementById("headerSearchInput");
    const brandSelect = document.getElementById("filterBrand");
    const maxPriceInput = document.getElementById("filterMaxPrice");
    const sortSelect = document.getElementById("sortVehicles");
    const resultsCount = document.getElementById("resultsCount");

    if (searchInput && initialQuery) {
      searchInput.value = initialQuery;
    }

    function applyFilters() {
      const text = (searchInput ? searchInput.value : initialQuery).toLowerCase().trim();
      const brand = brandSelect ? brandSelect.value : "";
      const maxPrice = maxPriceInput && maxPriceInput.value ? Number(maxPriceInput.value) : Infinity;
      const sortBy = sortSelect ? sortSelect.value : "score";

      let filtered = VEHICLES.filter((v) => {
        const matchesText =
          !text ||
          v.brand.toLowerCase().includes(text) ||
          v.model.toLowerCase().includes(text) ||
          v.city.toLowerCase().includes(text);
        const matchesBrand = !brand || v.brand === brand;
        const matchesPrice = v.priceUsd <= maxPrice;
        return matchesText && matchesBrand && matchesPrice;
      });

      if (sortBy === "price-asc") filtered.sort((a, b) => a.priceUsd - b.priceUsd);
      if (sortBy === "year-desc") filtered.sort((a, b) => b.year - a.year);
      if (sortBy === "score") filtered.sort((a, b) => computeValueScore(b) - computeValueScore(a));

      if (resultsCount) {
        resultsCount.textContent = `${filtered.length} vehículos encontrados`;
      }

      catalogGrid.innerHTML =
        filtered.length > 0
          ? filtered.map((v, idx) => createVehicleCardHTML(v, idx)).join("")
          : `<p>No encontramos vehículos con esos filtros. Prueba ampliando el presupuesto o limpiando la búsqueda.</p>`;

      updateCompareUI();
    }

    [brandSelect, maxPriceInput, sortSelect].forEach((el) => {
      if (el) el.addEventListener("input", applyFilters);
    });

    applyFilters();

    if (params.get("comparar") === "1") {
      openComparePanel();
    }
  }

  // 3. Pantalla Detalle (detalle.html)
  const detailContainer = document.getElementById("vehicleDetailRoot");
  if (detailContainer) {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || VEHICLES[0].id;
    const vehicle = VEHICLES.find((v) => v.id === id) || VEHICLES[0];
    const score = computeValueScore(vehicle);
    const priceBs = Math.round(vehicle.priceUsd * TASA_BCV).toLocaleString("es-VE");

    const photos = vehicle.gallery || [vehicle.imageUrl];

    detailContainer.innerHTML = `
      <nav class="breadcrumb" aria-label="Ruta de navegación">
        <a href="index.html">Inicio</a>
        <span>›</span>
        <a href="listado.html">Vehículos Usados</a>
        <span>›</span>
        <a href="listado.html?q=${encodeURIComponent(vehicle.brand)}">${vehicle.brand}</a>
        <span>›</span>
        <span>${vehicle.model}</span>
      </nav>

      <div class="detail-grid">
        <div>
          <section class="detail-gallery" aria-label="Galería del vehículo">
            <div id="mainGalleryView" class="card-media">
              ${buildVehiclePhoto(vehicle, photos[0], "Foto 1", true)}
            </div>
            <div class="thumbs-row" role="tablist" aria-label="Fotos disponibles">
              ${photos
                .map(
                  (photoUrl, idx) => `
                <button type="button" class="thumb-btn ${idx === 0 ? "active" : ""}" data-photo="${photoUrl}" data-angle="Foto ${idx + 1}" aria-label="Ver Foto ${idx + 1}">
                  ${buildVehiclePhoto(vehicle, photoUrl, `Foto ${idx + 1}`, false)}
                </button>
              `
                )
                .join("")}
            </div>
          </section>

          <section class="specs-card" style="margin-top: 20px;" aria-label="Ficha técnica">
            <h2 class="section-title">Especificaciones Técnicas</h2>
            <table class="specs-table">
              <tbody>
                <tr><td><strong>Marca</strong></td><td>${vehicle.brand}</td></tr>
                <tr><td><strong>Modelo</strong></td><td>${vehicle.model}</td></tr>
                <tr><td><strong>Año</strong></td><td>${vehicle.year}</td></tr>
                <tr><td><strong>Kilometraje</strong></td><td>${vehicle.km.toLocaleString("es-VE")} km</td></tr>
                <tr><td><strong>Transmisión</strong></td><td>${vehicle.transmission}</td></tr>
                <tr><td><strong>Carrocería</strong></td><td>${vehicle.bodyType} (${vehicle.doors} puertas)</td></tr>
                <tr><td><strong>Color</strong></td><td>${vehicle.color}</td></tr>
                <tr><td><strong>Combustible</strong></td><td>${vehicle.fuel}</td></tr>
              </tbody>
            </table>
            <h3 style="margin-top: 18px; font-size: 1rem;">Descripción del vendedor</h3>
            <p style="margin-top: 6px; color: var(--color-text-muted);">${vehicle.description}</p>
          </section>
        </div>

        <aside class="detail-info-card" aria-label="Resumen de compra y contacto">
          <p class="card-meta">${vehicle.year} · ${vehicle.km.toLocaleString("es-VE")} km · ${vehicle.city}</p>
          <h1 style="font-size: 1.5rem; margin: 6px 0 12px;">${vehicle.brand} ${vehicle.model}</h1>
          <span class="badge-score" style="position: static; display: inline-block; margin-bottom: 12px;">
            Índice Valor/Uso: ${score} / 100 pts
          </span>
          <div style="font-size: 2rem; font-weight: 800;">US$ ${vehicle.priceUsd.toLocaleString("es-VE")}</div>
          <p class="card-meta" style="margin-bottom: 18px;">Ref. Bs. ${priceBs}</p>

          <div style="display: flex; flex-direction: column; gap: 10px;">
            <button type="button" class="btn btn-primary" onclick="alert('Consulta enviada al vendedor de ${vehicle.brand} ${vehicle.model}.')">
              Contactar al vendedor
            </button>
            <button type="button" class="btn btn-outline" data-compare-btn="${vehicle.id}" onclick="toggleCompare('${vehicle.id}')">
              + Comparar
            </button>
          </div>

          <div style="margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--color-border); font-size: 0.85rem; color: var(--color-text-muted);">
            <strong>Consejos de verificación:</strong>
            <ul style="margin-top: 6px; padding-left: 18px;">
              <li>Revisa los seriales de carrocería y motor antes de transferir.</li>
              <li>Realiza la inspección mecánica en un lugar público y seguro.</li>
            </ul>
          </div>
        </aside>
      </div>
    `;

    // Interactividad de miniaturas
    const mainView = document.getElementById("mainGalleryView");
    document.querySelectorAll(".thumb-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".thumb-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        mainView.innerHTML = buildVehiclePhoto(
          vehicle,
          btn.getAttribute("data-photo"),
          btn.getAttribute("data-angle"),
          true
        );
      });
    });
  }

  updateCompareUI();
});