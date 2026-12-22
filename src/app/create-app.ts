// Ensambla la aplicación Express conectando middlewares, seguridad y rutas de cada módulo.
// Recibe el pool de PostgreSQL por parámetro para poder inyectar la base de pruebas en Vitest.
import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { type ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import type { Pool } from '../shared/db.ts';
import { logger } from '../shared/logger.ts';
import type { OperationLog } from '../shared/operation-log.ts';
import { createTaskRepository } from '../tasks/task.repository.ts';
import { createTaskRouter } from '../tasks/task.routes.ts';
import { createUserRepository } from '../users/user.repository.ts';
import { createUserRouter } from '../users/user.routes.ts';
import { createVehicleRepository } from '../vehicles/vehicle.repository.ts';
import { createVehicleRouter } from '../vehicles/vehicle.routes.ts';


/** Ruta donde Vite genera los archivos estáticos del frontend en producción (npm run build). */
const webDist = path.resolve(import.meta.dirname, '../../dist/web');

/** Métodos HTTP que modifican estado y deben quedar auditados en el log de operaciones (H5.2). */
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** Middleware global que captura errores de validación, integridad SQL y fallos inesperados. */
const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  // Errores de validación de esquemas Zod (cuerpo JSON o parámetros de ruta inválidos).
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Datos no válidos', issues: error.issues });
    return;
  }
  // Código 23503 de PostgreSQL: violación de llave foránea (ej. sellerId inexistente).
  if ((error as { code?: string }).code === '23503') {
    res.status(400).json({ error: 'Referencia inválida en base de datos' });
    return;
  }
  logger.error('Error no controlado', error);
  res.status(500).json({ error: 'Error interno del servidor' });
};

/** Crea y configura la instancia principal de Express con todas sus rutas API. */
export function createApp({
  pool,
  operationLog,
}: {
  pool: Pool;
  operationLog?: OperationLog;
}) {
  const app = express();

  // Seguridad básica: oculta la cabecera X-Powered-By y limita el tamaño del JSON entrante.
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Registra cada petición HTTP solo cuando DEBUG=true está activo (H2.2).
  app.use((req, _res, next) => {
    logger.debug(`${req.method} ${req.url}`);
    next();
  });

  // Auditoría append-only (H5.2): si hay un OperationLog activo, guarda una línea JSON
  // cada vez que termina una operación de escritura exitosa (2xx) sobre /api/<entidad>.
  if (operationLog) {
    app.use('/api', (req, res, next) => {
      if (!WRITE_METHODS.has(req.method)) {
        next();
        return;
      }

      res.on('finish', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) return;

        // Extrae entidad e id opcional desde req.path (ej. "/tasks/5" -> entity="tasks", id=5)
        const segments = req.path.split('/').filter(Boolean);
        const entity = segments[0] ?? 'unknown';
        const rawId = segments[1] !== undefined ? Number(segments[1]) : undefined;
        const id = rawId !== undefined && Number.isInteger(rawId) ? rawId : undefined;

        void operationLog
          .write(id !== undefined ? { action: req.method, entity, id } : { action: req.method, entity })
          .catch((err: unknown) => logger.error('Error al escribir en operationLog', err));
      });

      next();
    });
  }

  // Endpoint de verificación de salud del servidor y conexión a PostgreSQL.
  app.get('/api/health', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });

  // Monta los routers de cada funcionalidad conectándolos con su repositorio SQL.
  app.use('/api/tasks', createTaskRouter(createTaskRepository(pool)));
  app.use('/api/vehicles', createVehicleRouter(createVehicleRepository(pool)));
  // --- Montaje de /api/users antes del 404 y tras express.json() ---
  app.use('/api/users', createUserRouter(createUserRepository(pool)));

  // Responde 404 en JSON para cualquier ruta bajo /api que no exista.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
  });

  // Sirve el frontend compilado cuando existe dist/web (entorno de producción).
  if (existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  // El manejador de errores debe registrarse siempre al final de todas las rutas.
  app.use(errorHandler);
  return app;
}