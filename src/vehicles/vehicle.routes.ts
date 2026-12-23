// Rutas HTTP de la entidad "vehicles" (H5.1 + H5.3 CSV).
// Cada endpoint valida la entrada con Zod, delega el SQL al repositorio
// y responde con el código de estado HTTP correspondiente:
//   GET    /api/vehicles             200 lista de vehículos
//   GET    /api/vehicles/export/csv  200 descarga inventario en CSV (H5.3)
//   POST   /api/vehicles/import/csv  201 importa lote desde CSV · 400 si hay filas inválidas (H5.3)
//   GET    /api/vehicles/:id         200 detalle de un vehículo · 404 si no existe
//   POST   /api/vehicles             201 vehículo creado · 400 si los datos fallan
//   PUT    /api/vehicles/:id         200 vehículo actualizado · 400 · 404
//   DELETE /api/vehicles/:id         204 eliminado sin contenido · 404
import express, { Router } from 'express';
import { z } from 'zod';
import { parseVehiclesCsv, vehiclesToCsv } from './vehicle.csv.ts';
import { VehicleInput, VehicleReservationInput } from './vehicle.model.ts';
import type { VehicleRepository } from './vehicle.repository.ts';
//Importa los middlewares de autenticación (401) y autorización por rol (403).
import { requireAuth, requireRole } from '../shared/role.middleware.ts';

/** Valida que el parámetro :id de la URL sea un número entero positivo. */
const IdParam = z.coerce.number().int().positive();

/** Construye el router Express recibiendo el repositorio por inyección de dependencias. */
export function createVehicleRouter(vehicles: VehicleRepository): Router {
  const router = Router();

  // Lista los vehículos ordenados del más reciente al más antiguo.
  router.get('/', async (_req, res) => {
    res.json(await vehicles.list());
  });

  // Historia H5.3 · Exporta todo el inventario de vehículos en formato CSV descargable.
  router.get('/export/csv', async (_req, res) => {
    const list = await vehicles.list();
    const csv = vehiclesToCsv(list);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="vehiculos.csv"');
    res.status(200).send(csv);
  });

  // Historia H5.3 · Importa múltiples vehículos desde un cuerpo text/csv o text/plain.
  router.post(
    '/import/csv',
  // H11.2 · Requiere sesión/cabecera válida (401) y rol de inventario (403).
    requireAuth,
    requireRole('vendedor', 'concesionario', 'admin'),
    express.text({ type: ['text/csv', 'text/plain'], limit: '1mb' }),
    async (req, res) => {
      const rawCsv = typeof req.body === 'string' ? req.body : '';
      const parsed = parseVehiclesCsv(rawCsv);

      if (!parsed.ok) {
        res.status(400).json({ error: 'CSV inválido', details: parsed.errors });
        return;
      }

      const created = [];
      for (const item of parsed.items) {
        created.push(await vehicles.create(item));
      }

      res.status(201).json({ imported: created.length, vehicles: created });
    },
  );

  // H11.2 · Reporte agregado reservado a concesionario y admin (401 sin auth, 403 sin permiso).
router.get(
  '/reports/sellers',
  requireAuth,
  requireRole('concesionario', 'admin'),
  async (_req, res) => {
    res.json(await vehicles.getSellerInventoryReport());
  },
);

  // Busca un vehículo específico por su ID numérico; devuelve 404 si no existe.
  router.get('/:id', async (req, res) => {
    const vehicle = await vehicles.findById(IdParam.parse(req.params.id));
    if (!vehicle) {
      res.status(404).json({ error: 'Vehículo no encontrado' });
      return;
    }
    res.json(vehicle);
  });

  // H11.2 · Alta de vehículos restringida a roles de inventario.
router.post(
  '/',
  requireAuth,
  requireRole('vendedor', 'concesionario', 'admin'),
  async (req, res) => {
    const input = VehicleInput.parse(req.body);
    res.status(201).json(await vehicles.create(input));
  },
);

 // H11.2 · Edición de vehículos restringida a roles de inventario.
router.put(
  '/:id',
  requireAuth,
  requireRole('vendedor', 'concesionario', 'admin'),
  async (req, res) => {
    const vehicle = await vehicles.update(
      IdParam.parse(req.params.id),
      VehicleInput.parse(req.body),
    );
    if (!vehicle) {
      res.status(404).json({ error: 'Vehículo no encontrado' });
      return;
    }
    res.json(vehicle);
  },
);

  // H11.2 · Solo 'admin' puede eliminar vehículos.
  // Si no hay usuario autenticado -> requireAuth responde 401.
  // Si hay usuario pero su rol no es 'admin' -> requireRole responde 403.
  router.delete(
  '/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const removed = await vehicles.remove(IdParam.parse(req.params.id));
    res.status(removed ? 204 : 404).end();
  },
);

// H11.2 · Reservas requieren usuario autenticado con rol válido del dominio.
router.post(
  '/:id/reserve',
  requireAuth,
  requireRole('comprador', 'vendedor', 'concesionario', 'admin'),
  async (req, res) => {
    const vehicleId = IdParam.parse(req.params.id);
    const input = VehicleReservationInput.parse(req.body);
    const result = await vehicles.reserveVehicle(vehicleId, input);

    if (!result.ok) {
      if (result.code === 'NOT_FOUND') {
        res.status(404).json({ error: 'Vehículo no encontrado' });
        return;
      }
      res.status(409).json({ error: 'El vehículo no está disponible para reserva' });
      return;
    }

    res.status(201).json(result.data);
  },
);
  return router;
}

