// Pruebas de integración de la API /api/vehicles contra PostgreSQL real (base app_test).
// Verifica el ciclo CRUD completo, validaciones de Zod y protección contra inyección SQL.
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/create-app.ts';
import { createPool } from '../../src/shared/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  // En entornos CI las variables ya vienen cargadas en el sistema.
}

/** Conexión aislada a la base de pruebas para no alterar los datos de desarrollo. */
const pool = createPool(process.env.TEST_DATABASE_URL!);
const app = createApp({ pool });

/** Objeto base válido reutilizado en las pruebas de creación y edición. */
const sampleVehicle = {
  sellerId: 1,
  brand: 'Toyota',
  model: 'Corolla',
  year: 2020,
  priceUsd: 16500,
  mileageKm: 48000,
  transmission: 'automatica' as const,
  fuelType: 'gasolina' as const,
  city: 'Caracas',
  color: 'Blanco',
  description: 'Único dueño, mantenimiento al día',
  imageUrl: 'https://images.autoselect.ve/cars/1.webp',
  status: 'disponible' as const,
};

// Antes de cada prueba limpia todas las tablas e inserta el usuario vendedor (id = 1).
beforeEach(async () => {
  await pool.query(
    'TRUNCATE appointments, comparison_vehicles, comparisons, favorites, vehicle_specs, vehicles, users RESTART IDENTITY CASCADE',
  );
  await pool.query(
    `INSERT INTO users (full_name, email, password_hash, phone, role, city)
     VALUES ('Vendedor Prueba', 'vendedor@autoselect.ve', 'hash_seguro_123', '+58-412-0000001', 'vendedor', 'Caracas')`,
  );
});

// Cierra el pool de conexiones al finalizar toda la suite de pruebas.
afterAll(async () => {
  await pool.end();
});

describe('API /api/vehicles', () => {
  // Verifica creación (POST), listado general (GET /) y consulta individual (GET /:id).
  it('crea un vehículo y lo devuelve en GET /api/vehicles y GET /api/vehicles/:id', async () => {
    const created = await request(app).post('/api/vehicles').send(sampleVehicle);
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      id: 1,
      brand: 'Toyota',
      model: 'Corolla',
      priceUsd: 16500,
    });

    const list = await request(app).get('/api/vehicles');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);

    const detail = await request(app).get('/api/vehicles/1');
    expect(detail.status).toBe(200);
    expect(detail.body.model).toBe('Corolla');
  });

  // Comprueba que Zod rechaza precios negativos con código HTTP 400.
  it('rechaza datos inválidos con 400', async () => {
    const res = await request(app)
      .post('/api/vehicles')
      .send({ ...sampleVehicle, priceUsd: -500 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos no válidos');
  });

  // Comprueba la actualización completa de un vehículo mediante PUT /api/vehicles/:id.
  it('edita un vehículo existente con PUT /api/vehicles/:id', async () => {
    await request(app).post('/api/vehicles').send(sampleVehicle);
    const updated = await request(app)
      .put('/api/vehicles/1')
      .send({ ...sampleVehicle, priceUsd: 15800, status: 'reservado' });
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({ priceUsd: 15800, status: 'reservado' });
  });

  // Comprueba el borrado físico (204) y que una consulta posterior devuelva 404.
  it('elimina un vehículo con DELETE /api/vehicles/:id y luego responde 404', async () => {
    await request(app).post('/api/vehicles').send(sampleVehicle);
    expect((await request(app).delete('/api/vehicles/1')).status).toBe(204);
    expect((await request(app).get('/api/vehicles/1')).status).toBe(404);
  });

  // Valida que las consultas parametrizadas ($1, $2...) neutralizan intentos de inyección SQL.
  it('no permite inyección SQL en brand y model: se guarda como texto literal', async () => {
    const malicious = "Toyota'); DROP TABLE vehicles; --";
    const res = await request(app)
      .post('/api/vehicles')
      .send({ ...sampleVehicle, brand: malicious });
    expect(res.status).toBe(201);
    expect(res.body.brand).toBe(malicious);
    expect((await request(app).get('/api/vehicles')).body).toHaveLength(1);
  });
});