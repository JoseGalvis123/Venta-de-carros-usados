# Ingeniería inversa · TuCarro Venezuela

> Historia H1.1. Estudia el sitio con las DevTools del navegador (F12) y documenta al menos
> 10 hallazgos con capturas. Guarda las capturas en `docs/img/`.
>
> Reglas: se recrea la experiencia, no la marca. No descargues sus archivos; no recrees
> pantallas de inicio de sesión ni de pago.

## 1. Estructura (pestaña Elements)

- **Etiquetas semánticas usadas y faltantes:** Emplea `<header role="banner" class="nav-header nav-header-full">`, `<main role="main" id="root-app">` y `<footer role="contentinfo" class="nav-footer">`. Sin embargo, abusa de contenedores genéricos `<div>` anidados para las tarjetas de vehículos y bloques de especificaciones, omitiendo etiquetas semánticas clave como `<nav>` explícito para los filtros facetados, `<article>` para cada ficha de vehículo en el listado y `<aside>` para la columna lateral de filtros y contacto.
- **Organización del layout:** Combina `Flexbox` en la barra superior de navegación, botones de acción (`display: flex`) y tiras de miniaturas, con un esquema de dos columnas asimétricas (panel lateral de filtros a la izquierda y grilla de resultados a la derecha) en `listado.tucarro.com.ve`, además de reglas rígidas (`min-width: fit-content`, `display: table` en `body`) que provocan desbordamiento horizontal en pantallas móviles de `375 px`.

## 2. Sistema de diseño (pestaña Elements → Computed)

| Elemento              | Valor                                                                                                             |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Color principal       | `#3483FA` (azul primario en botones de acción `.andes-button`) y amarillo institucional en cabecera               |
| Color de fondo        | `#ededed` (fondo general de página) y `#ffffff` (superficie de tarjetas y contenedores)                           |
| Tipografía de títulos | `Proxima Nova` (cargada desde CDN `http2.mlstatic.com` con fallback a `-apple-system, Roboto, Arial, sans-serif`) |
| Tipografía de texto   | `Proxima Nova`, `-apple-system, Roboto, Arial, sans-serif` (`-webkit-font-smoothing: antialiased`)                |
| Tamaño base del texto | `14px` en cuerpo base; `16px` a `36px` en títulos y precios destacados                                            |
| Espaciado típico      | `16px` y `24px` (`padding: 24px 16px` en contenedores; `0px 24px` en botones grandes)                             |
| Radio de bordes       | `6px` en botones principales y tarjetas de vehículos                                                              |

## 3. Red (pestaña Network → Fetch/XHR)

- ¿Qué peticiones hace al cargar? ¿A qué URL?
  Al cargar una ficha (`articulo.tucarro.com.ve`) se disparan `190` peticiones (`1.4 MB` transferidos, `13.9 MB` de recursos, `Finish: 13.04 s`), destacando llamadas `XHR`/`Fetch` hacia endpoints internos de recomendaciones (`.../recommendations`, estado `200`, `449 ms`), telemetría continua (`.../metrics`, estado `200`, `1.1 kB`), validación anti-bot (`recaptcha__es_419.js`) y scripts de publicidad (`gpt`).

- ¿Qué formato tienen los datos (JSON)? Pega un ejemplo resumido.
  Las peticiones asíncronas intercambian cargas ligeras en formato `JSON` para telemetría, sugerencias de búsqueda y carruseles de vehículos relacionados:

```json
  {
    "site_id": "MLV",
    "category_id": "MLV1744",
    "item_id": "MLV1032086154",
    "currency_id": "USD",
    "price": 13800,
    "attributes": [
      { "id": "YEAR", "value_name": "2010" },
      { "id": "KILOMETERS", "value_name": "232.700 km" }
    ]
  }

- ¿Qué pasa en la red cuando filtras o buscas?
Al ejecutar una búsqueda desde el inicio (tucarro.com.ve/jm/search?as_word=...), redirige al subdominio especializado listado.tucarro.com.ve/<marca>#D[A:<termino>] y actualiza dinámicamente las facetas de ubicación y condición sin recargar toda la cabecera.


## 4. Estado (pestaña Application)

- ¿Qué guarda en la URL (parámetros)?
Utiliza fragmentos y parámetros de trazabilidad y estado de búsqueda en la URL, como #D[A:Ford] en el listado y #polycard_client=search-desktop&price_drop=not_apply&be_origin=backend&overlay_label=n... en la vista de detalle para rastrear el origen del clic.

- ¿Qué guarda en cookies y localStorage?
En localStorage (https://articulo.tucarro.com.ve) persiste claves de atribución publicitaria y referencia externa (_gcl_ls, lastExternalReferrer, lastExternalReferrerTime), sin almacenar preferencias del usuario como vehículos favoritos o listas de comparación.


## 5. Rendimiento y accesibilidad (pestaña Lighthouse)

## 5. Rendimiento y accesibilidad

| Métrica | Sitio original (TuCarro) | Mi versión: (AutoSelect VE) |
| --- | --- | --- |
| Rendimiento (Performance) | `26 / 100` | `93 / 100` |
| Accesibilidad (Accessibility) | `78 / 100` | `96 / 100` |
| Buenas prácticas (Best Practices) | `54 / 100` | `96 / 100` |
| SEO | `100 / 100` | `100 / 100` |

*Evidencia Lighthouse de mi versión:* ![Auditoría Lighthouse Mi Versión](img/docscapturas-sprint1_11-lighthouse-mi-version.png)


## 6. Hallazgos

| # | Hallazgo | Captura |
| --- | --- | --- |
| 1 | **Arquitectura por subdominios y estructura base:** El portal principal (`tucarro.com.ve`) opera sobre el framework propietario *Nordic* con contenedores `<header>`, `<main id="root-app">` y `<footer>`, priorizando una barra superior amarilla con buscador centralizado. | ![Estructura Home](img/docscapturas-sprint1_01-estructura-home.png.png) |

| 2 | **Layout de dos columnas en listado:** `listado.tucarro.com.ve` organiza los resultados sobre fondo `#ededed` con un panel izquierdo de filtros facetados (*Usado*, *Tiendas oficiales*, *Ubicación*) y una grilla derecha de tarjetas con foto, precio en `US$`, año y kilometraje. | ![Estructura Listado](img/docscapturas-sprint1_02-estructura-listado.png.png) |

| 3 | **Ficha de detalle con doble moneda y breadcrumb:** `articulo.tucarro.com.ve` presenta ruta jerárquica (*Carros, Motos y Otros > Carros y Camionetas > Ford > Explorer*), galería vertical de miniaturas y tarjeta de contacto (`372 × 252.84 px`) con precio en `US$` y conversión referencial en `Bs.`. | ![Estructura Detalle](img/docscapturas-sprint1_03-estructura-detalle.png.png) |

| 4 | **Sistema de diseño Andes UI y color de acción:** Los botones principales usan la clase `.andes-button` con color de fondo `#3483FA`, altura de `48 px`, `padding: 0px 24px` y soporte nativo de enfoque por teclado. | ![Sistema de Diseño Colores](img/docscapturas-sprint1_04-sistema-diseño-colores.png.png) |

| 5 | **Tipografía personalizada desde CDN:** El texto renderiza con la fuente `Proxima Nova` servida como recurso de red desde `mlstatic.com` con suavizado `antialiased` y metadatos de familia ofuscados. | ![Sistema de Diseño Tipografía](img/docscapturas-sprint1_05-sistema-diseno-tipografia.png.png) |

| 6 | **Sobrecarga de peticiones de red y scripts externos:** La ficha dispara `190` solicitudes (`13.9 MB` de recursos, `Finish: 13.04 s`) debido a múltiples llamadas `fetch` de telemetría (`metrics`), `reCAPTCHA` y publicidad (`gpt`), aunque optimiza fotos en `.webp`. | ![Peticiones de Red](img/docscapturas-sprint1_06-peticiones-red.png.png) |

| 7 | **Persistencia orientada solo a analítica:** `localStorage` registra claves de origen de tráfico (`_gcl_ls`, `lastExternalReferrer`), sin guardar historial de comparación ni filtros activos del comprador. | ![Estado y LocalStorage](img/docscapturas-sprint1_07-estado-storage.png.png) |

| 8 | **Fallo de adaptabilidad móvil a `375 px`:** La regla `min-width: fit-content` impide que la ficha se ajuste al ancho de un teléfono (`375 × 812 px`), cortando horizontalmente la fotografía principal y el carrusel inferior. | ![Vista Responsiva 375px](img/docscapturas-sprint1_08-responsive-375px.png.png) |

| 9 | **Bajo rendimiento en Lighthouse (`26 / 100`):** La auditoría refleja un fuerte castigo en *Performance* (`26`) y *Best Practices* (`54`) por el bloqueo del hilo principal con scripts de terceros, frente a `78` en *Accessibility* y `100` en *SEO*. | ![Auditoría Lighthouse Original](img/docscapturas-sprint1_09-lighthouse-original.png.png) |

| 10 | **Ausencia de comparador multicriterio:** El sitio solo muestra un carrusel estático (*"Estos vehículos también podrían interesarte"*) y atributos planos (`Color`, `Puertas`), obligando al usuario a abrir pestañas sueltas para comparar precio, año y kilometraje. | ![Oportunidades de Mejora](img/docscapturas-sprint1_10-oportunidades-mejora.png.png) |


## 7. Tres mejoras que hice en mi versión (H1.3)

1. Comparador multicriterio lado a lado con Índice Valor/Uso (`0–100 pts`): A diferencia de TuCarro —donde el comprador debe abrir múltiples pestañas para comparar opciones manualmente—, implementamos selección directa de hasta 3 vehículos con persistencia en `localStorage` y una tabla comparativa que pondera precio (`40 %`), año (`30 %`) y kilometraje (`30 %`).

2. Optimización drástica de rendimiento y carga (`26 → 93` en Lighthouse): Eliminamos rastreadores publicitarios externos, scripts de telemetría de terceros y bloqueos del hilo principal (`190` peticiones en el sitio original), utilizando HTML/CSS/JS puro e imágenes locales optimizadas con carga diferida (`loading="lazy"` y `decoding="async"`).

3. Diseño Mobile-First fluido (`375 px`) y HTML semántico accesible (`78 → 96` en Accesibilidad): Corregimos el desbordamiento horizontal detectado en TuCarro a `375 px` mediante `CSS Grid` y `Flexbox` adaptativos, estructurando la interfaz con etiquetas semánticas (`<header>`, `<nav>`, `<main>`, `<aside>`, `<article>`, `<footer>`), textos alternativos descriptivos y atributos `ARIA`.
```
