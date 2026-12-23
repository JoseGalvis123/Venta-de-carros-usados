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
  // H11.2 · Se envía x-user-role: vendedor porque POST /api/vehicles exige autenticación y rol autorizado.  
    const created = await request(app)
      .post('/api/vehicles')
      .set('x-user-role', 'vendedor')
      .send(sampleVehicle);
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
  // H11.2 · Pasa primero el guard de rol para verificar que Zod siga devolviendo 400 ante datos inválidos.
    const res = await request(app)
      .post('/api/vehicles')
      .set('x-user-role', 'vendedor')
      .send({ ...sampleVehicle, priceUsd: -500 });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Datos no válidos');
  });

  // Comprueba la actualización completa de un vehículo mediante PUT /api/vehicles/:id.
  it('edita un vehículo existente con PUT /api/vehicles/:id', async () => {
  // H11.2 · Se envía x-user-role: vendedor para pasar requireAuth y requireRole en POST y PUT.
  await request(app).post('/api/vehicles').set('x-user-role', 'vendedor').send(sampleVehicle);
  // Verifica el código 200 y el cuerpo actualizado tras pasar el guard de rol vendedor.
const updated = await request(app)
  .put('/api/vehicles/1')
  .set('x-user-role', 'vendedor')
  .send({ ...sampleVehicle, priceUsd: 15800, status: 'reservado' });
expect(updated.status).toBe(200);
expect(updated.body).toMatchObject({ priceUsd: 15800, status: 'reservado' });
  });

  // Comprueba el borrado físico (204) y que una consulta posterior devuelva 404.
  it('elimina un vehículo con DELETE /api/vehicles/:id y luego responde 404', async () => {
  // H11.2 · El alta previa usa vendedor; DELETE exige admin (único rol autorizado para borrar).
  await request(app).post('/api/vehicles').set('x-user-role', 'vendedor').send(sampleVehicle);
  expect((await request(app).delete('/api/vehicles/1').set('x-user-role', 'admin')).status).toBe(204);
  expect((await request(app).get('/api/vehicles/1')).status).toBe(404);
  });

  // Valida que las consultas parametrizadas ($1, $2...) neutralizan intentos de inyección SQL.
  it('no permite inyección SQL en brand y model: se guarda como texto literal', async () => {
    const malicious = "Toyota'); DROP TABLE vehicles; --";
  // H11.2 · Se autentica como vendedor para llegar al controlador y validar el escapado de parámetros.
  const res = await request(app)
    .post('/api/vehicles')
    .set('x-user-role', 'vendedor')
    .send({ ...sampleVehicle, brand: malicious });
    expect(res.status).toBe(201);
    expect(res.body.brand).toBe(malicious);
    expect((await request(app).get('/api/vehicles')).body).toHaveLength(1);
  });

  // Historia H10.4 · Prueba de integración contra PostgreSQL real (base app_test).
  // Verifica que el endpoint GET /api/vehicles/reports/sellers ejecute el INNER JOIN
  // entre users y vehicles, agrupe por vendedor (GROUP BY) y calcule las métricas agregadas.
  it('devuelve el reporte agregado por vendedor con INNER JOIN y GROUP BY en GET /api/vehicles/reports/sellers', async () => {
    // Paso 1: Creamos un segundo usuario (id = 2, rol "concesionario") en la tabla users.
    // El hook beforeEach ya dejó creado el usuario id = 1 ("Vendedor Prueba").
    // Tener 2 usuarios distintos permite verificar que GROUP BY separa las métricas por vendedor.
    await pool.query(
      `INSERT INTO users (full_name, email, password_hash, phone, role, city)
       VALUES ('Concesionario Valencia', 'concesionario@autoselect.ve', 'hash_seguro_456', '+58-414-0000002', 'concesionario', 'Valencia')`,
    );

    // Paso 2: Insertamos 2 vehículos asociados al Vendedor 1 (sellerId = 1) mediante la API REST:
    // - Vehículo A: $15.000 USD, estado 'disponible' (cuenta en totalVehicles y en availableVehicles).
    // - Vehículo B: $25.000 USD, estado 'vendido' (cuenta en totalVehicles, pero NO en availableVehicles).
    // Resultado esperado para sellerId = 1: total = 2, disponibles = 1, promedio = $20.000, total valor = $40.000.
    await request(app)
     .post('/api/vehicles')
     .set('x-user-role', 'vendedor')
     .send({
      ...sampleVehicle,
      sellerId: 1,
      priceUsd: 15000,
      status: 'disponible',
    });
    await request(app)
     .post('/api/vehicles')
     .set('x-user-role', 'vendedor')
     .send({
      ...sampleVehicle,
      sellerId: 1,
      model: 'Hilux',
      priceUsd: 25000,
      status: 'vendido',
    });

  // Paso 3: Insertamos 1 vehículo de $50.000 USD ('disponible') para el Concesionario 2 (sellerId = 2).
  // Como $50.000 > $40.000, la cláusula ORDER BY total_inventory_value_usd DESC debe ubicarlo de primero.
    await request(app)
     .post('/api/vehicles')
     .set('x-user-role', 'vendedor')
     .send({
      ...sampleVehicle,
      sellerId: 2,
      brand: 'Ford',
      model: 'Explorer',
      priceUsd: 50000,
      status: 'disponible',
    });

    // Paso 4: Consultamos el reporte SQL y validamos HTTP 200 y las 2 filas agrupadas.
    const report = await request(app)
    .get('/api/vehicles/reports/sellers')
    .set('x-user-role', 'concesionario');
    expect(report.status).toBe(200);
    expect(report.body).toHaveLength(2);

    // Verificación grupo 1 (mayor valor de inventario: Concesionario Valencia).
    expect(report.body[0]).toMatchObject({
      sellerId: 2,
      sellerName: 'Concesionario Valencia',
      sellerRole: 'concesionario',
      sellerCity: 'Valencia',
      totalVehicles: 1,
      availableVehicles: 1,
      averagePriceUsd: 50000,
      totalInventoryValueUsd: 50000,
    });
    // Verificación grupo 2 (Vendedor Prueba: promedio exacto de (15.000 + 25.000) / 2 = 20.000).
    expect(report.body[1]).toMatchObject({
      sellerId: 1,
      sellerName: 'Vendedor Prueba',
      sellerRole: 'vendedor',
      sellerCity: 'Caracas',
      totalVehicles: 2,
      availableVehicles: 1,
      averagePriceUsd: 20000,
      totalInventoryValueUsd: 40000,
    });
  });
  // Historia H10.6 · Transacción multi-tabla (COMMIT):
  // Reserva un vehículo disponible y comprueba que se actualizan/crean filas en
  // vehicles (status='reservado'), appointments y vehicle_specs dentro de la misma transacción.
  it('POST /api/vehicles/:id/reserve confirma la transacción en vehicles, appointments y vehicle_specs (H10.6)', async () => {
    // 1. Creamos un segundo usuario (id = 2) que actuará como comprador.
    const buyer = await pool.query<{ id: number }>(
      `INSERT INTO users (full_name, email, password_hash, phone, role, city)
       VALUES ('Comprador Caracas', 'comprador@autoselect.ve', 'hash_seguro_123', '+58-414-2222222', 'comprador', 'Caracas')
       RETURNING id`,
    );
    const buyerId = buyer.rows[0]!.id;

 // 2. Publicamos un vehículo disponible (sellerId = 1).
const created = await request(app)
  .post('/api/vehicles')
  .set('x-user-role', 'vendedor')
  .send(sampleVehicle);
expect(created.status).toBe(201);
const vehicleId = created.body.id as number;

// 3. Ejecutamos la reserva transaccional sobre las 3 tablas.
const reservation = await request(app)
  .post(`/api/vehicles/${vehicleId}/reserve`)
  .set('x-user-role', 'comprador')
  .send({
        buyerId,
        scheduledAt: '2026-12-20T15:00:00.000Z',
        location: 'Concesionario AutoSelect Las Mercedes, Caracas',
        notes: 'Revisión mecánica y verificación de título 2-1',
      });

    expect(reservation.status).toBe(201);
    expect(reservation.body.vehicle.status).toBe('reservado');
    expect(reservation.body.appointmentId).toBeGreaterThan(0);

    // 4. Verificamos directamente en PostgreSQL que las 3 tablas quedaron persistidas (COMMIT).
    const vehicleRow = await pool.query<{ status: string }>(
      'SELECT status FROM vehicles WHERE id = $1',
      [vehicleId],
    );
    expect(vehicleRow.rows[0]?.status).toBe('reservado');

    const appointmentRow = await pool.query<{ buyer_id: number; status: string }>(
      'SELECT buyer_id, status FROM appointments WHERE vehicle_id = $1',
      [vehicleId],
    );
    expect(appointmentRow.rows).toHaveLength(1);
    expect(appointmentRow.rows[0]).toMatchObject({ buyer_id: buyerId, status: 'confirmada' });

    const specRow = await pool.query<{ category: string; spec_value: string }>(
      'SELECT category, spec_value FROM vehicle_specs WHERE vehicle_id = $1 AND category = $2',
      [vehicleId, 'estado_reserva'],
    );
    expect(specRow.rows).toHaveLength(1);
    expect(specRow.rows[0]?.spec_value).toContain(`comprador #${buyerId}`);
  });

  // Historia H10.6 · Reversión de transacción (ROLLBACK):
  // Si el INSERT en appointments falla por llave foránea (buyerId inexistente),
  // el UPDATE previo en vehicles se revierte y el vehículo sigue 'disponible'.
  it('POST /api/vehicles/:id/reserve ejecuta ROLLBACK y mantiene el vehículo disponible si falla appointments (H10.6)', async () => {
    const created = await request(app)
  .post('/api/vehicles')
  .set('x-user-role', 'vendedor')
  .send(sampleVehicle);
    expect(created.status).toBe(201);
    const vehicleId = created.body.id as number;

    // Intentamos reservar con un buyerId = 999999 que no existe en users (viola FK 23503 en appointments).
    const failed = await request(app)
  .post(`/api/vehicles/${vehicleId}/reserve`)
  .set('x-user-role', 'comprador')
  .send({
    buyerId: 999999,
    scheduledAt: '2026-12-20T15:00:00.000Z',
    location: 'Centro Comercial Sambil, Caracas',
  });

    expect(failed.status).toBe(400);

    // Comprobamos que el UPDATE sobre vehicles fue revertido por ROLLBACK: sigue 'disponible'.
    const vehicleRow = await pool.query<{ status: string }>(
      'SELECT status FROM vehicles WHERE id = $1',
      [vehicleId],
    );
    expect(vehicleRow.rows[0]?.status).toBe('disponible');
  });
});