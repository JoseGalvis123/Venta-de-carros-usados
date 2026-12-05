# Arquitectura · Screaming architecture (AutoSelect VE)

Este proyecto usa **screaming architecture** (arquitectura que grita): al abrir `src/` se entiende
**de qué trata el producto** (**AutoSelect VE** — plataforma web de venta de carros usados con
comparador estable multicriterio y gestión de citas), no con qué tecnología está hecho. Cada carpeta
de primer nivel es una **funcionalidad del negocio**, y cada funcionalidad contiene lo suyo:
modelo, SQL, API y pantalla.

> El término viene de Robert C. Martin: así como el plano de una casa "grita" _cocina_, _dormitorio_,
> _baño_, la estructura de un sistema debe gritar _ventas_, _inventario_, _clientes_, no
> _controllers_, _models_, _services_.

## Estructura

```text
src/
├── vehicles/                   ← Catálogo, fichas técnicas y búsqueda de carros usados
│   ├── vehicle.model.ts        tipos + validación Zod (los usan la API y el frontend)
│   ├── vehicle.repository.ts   SQL escrito a mano y parametrizado
│   ├── vehicle.routes.ts       endpoints HTTP de la funcionalidad
│   ├── vehicle.api.ts          llamadas del frontend a esos endpoints
│   └── vehicle.view.ts         pantalla (DOM)
├── comparisons/                ← Comparador estable multicriterio e Índice Valor/Uso
│   ├── comparison.model.ts
│   ├── comparison.repository.ts
│   ├── comparison.routes.ts
│   ├── comparison.api.ts
│   └── comparison.view.ts
├── appointments/               ← Gestión de citas de inspección y prueba de manejo
│   ├── appointment.model.ts
│   ├── appointment.repository.ts
│   ├── appointment.routes.ts
│   ├── appointment.api.ts
│   └── appointment.view.ts
├── users/                      ← Compradores, vendedores particulares y concesionarios
│   ├── user.model.ts
│   ├── user.repository.ts
│   ├── user.routes.ts
│   ├── user.api.ts
│   └── user.view.ts
├── shared/                     ← lo técnico y reutilizable, sin reglas de ningún negocio
│   ├── config.ts  db.ts  logger.ts  http-client.ts  operation-log.ts
│   ├── structures/             tus estructuras de datos (E3): pila, lista, cola, tabla hash
│   └── algorithms/             tus algoritmos (E4): ordenamiento, búsqueda, benchmark
└── app/                        ← arranque: conecta las funcionalidades
    ├── server.ts               arranca la API y maneja las señales (SIGINT, SIGTERM)
    ├── create-app.ts           monta las rutas de cada funcionalidad
    └── web/                    index.html, main.ts (arranca las pantallas), styles.css
```

## Como se ve en nuestro producto · AutoSelect VE

```
src/
├── vehicles/       catálogo, filtros por marca/año/precio, fichas técnicas y estado
├── comparisons/    comparador estable multicriterio lado a lado e Índice Valor/Uso
├── appointments/   agendamiento y seguimiento de citas de inspección mecánica
├── users/          compradores, vendedores particulares y concesionarios verificados
├── shared/
└── app/
```

Sin leer una línea de código se sabe que es una plataforma de compraventa y comparación de vehículos
usados. Con capas técnicas (controllers/, models/, services/) podría ser cualquier cosa.

## Reglas

| Regla | Por qué ----------------------------| ------------------------------------------------------------- |
|Una carpeta por funcionalidad, con nombre del negocio en inglés y en plural (vehicles, comparisons, appointments, users) | La estructura cuenta qué hace el producto |
|Cada funcionalidad tiene su _.model.ts| Sus tipos son el contrato entre API, base de datos y pantalla|
|Prohibidas en src/ las carpetas por capa técnica: controllers, models, services, routes, views, utils, lib, server, web… | Repartirían una funcionalidad en cinco lugares |
|shared/ no importa nada de ninguna funcionalidad | Lo compartido no puede depender del negocio|
|Las funcionalidades no importan nada de app/| app/ conecta las funcionalidades, no al revés|
|Una funcionalidad puede usar otra solo a través de su _.model.ts o su repositorio| Así el acoplamiento se ve y se controla|
|Las migraciones viven en db/migrations/| PostgreSQL necesita un único orden de migraciones |

`tests/unit/architecture.test.ts` comprueba estas reglas en cada `npm test` y en la CI. Si alguien crea
`src/controllers/`, la CI queda en rojo.

## Cómo agregar una funcionalidad nueva

1. Crea la carpeta: src/vehicles/.
2. vehicle.model.ts: tipos y esquema Zod.
3. Migración db/migrations/002_autoselect_schema.sql con sus tablas.
4. vehicle.repository.ts: el SQL.
5. vehicle.routes.ts: los endpoints. Móntalos en src/app/create-app.ts: app.use('/api/vehicles', …).
6. vehicle.api.ts y vehicle.view.ts: la pantalla. Arráncala en src/app/web/main.ts.
7. Pruebas en tests/integration/vehicles.api.test.ts.

## Diagrama

```
flowchart LR
  U[Navegador] -->|HTTP| W[app/web<br/>main.ts]
  W --> V[vehicles · comparisons · appointments<br/>*.view.ts · *.api.ts]
  V -->|fetch /api| R[vehicles · comparisons · appointments<br/>*.routes.ts]
  R --> P[vehicles · comparisons · appointments<br/>*.repository.ts]
  P -->|SQL parametrizado| D[(PostgreSQL)]
  R -. usa .-> S[shared/<br/>structures · algorithms · logger]
```
