// Datos de prueba (historia H10.3).  Ejecuta:  npm run seed
//
// Genera 10.000 vehículos de ejemplo y sus relaciones usando generate_series,
// una función de PostgreSQL que produce una serie de números. Adaptado a AutoSelect VE.
// El script es reproducible: borra lo anterior y siempre deja los mismos datos.
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Falta DATABASE_URL. Copia .env.example a .env.');
  process.exit(1);
}

const TOTAL = 10_000;
const TOTAL_USERS = 500;
const client = new pg.Client({ connectionString: url });
await client.connect();

try {
  await client.query('BEGIN');
  await client.query(
    'TRUNCATE appointments, comparison_vehicles, comparisons, favorites, vehicle_specs, vehicles, users RESTART IDENTITY CASCADE',
  );

  // 1. Usuarios (compradores, vendedores particulares y concesionarios)
  await client.query(
    `INSERT INTO users (full_name, email, password_hash, phone, role, city, created_at)
     SELECT 'Usuario Demo ' || n,
            'usuario' || n || '@autoselect.ve',
            'hash_demo_seguro_12345',
            '+58-412-' || lpad((1000000 + n)::text, 7, '0'),
            (ARRAY['comprador', 'vendedor', 'concesionario'])[1 + (n % 3)],
            (ARRAY['Caracas', 'Valencia', 'Maracaibo', 'Barquisimeto', 'Lechería', 'Mérida'])[1 + (n % 6)],
            now() - (n || ' hours')::interval
     FROM generate_series(1, $1::int) AS n`,
    [TOTAL_USERS],
  );

  // 2. 10.000 vehículos usados con datos realistas y deterministas
  await client.query(
    `INSERT INTO vehicles (
       seller_id, brand, model, year, price_usd, mileage_km,
       transmission, fuel_type, city, color, description, image_url, status, created_at
     )
     SELECT 1 + ((n * 7) % $1::int),
            (ARRAY['Toyota', 'Chevrolet', 'Ford', 'Hyundai', 'Mitsubishi', 'Honda', 'Jeep', 'Nissan'])[1 + (n % 8)],
            (ARRAY['Corolla', 'Aveo', 'Fiesta', 'Elantra', 'Lancer', 'Civic', 'Grand Cherokee', 'Sentra', 'Fortuner', 'Silverado'])[1 + (n % 10)],
            2005 + (n % 22),
            round((4500 + ((n * 137) % 38500) + ((n % 99) / 100.0))::numeric, 2),
            (n * 23) % 245000,
            (ARRAY['automatica', 'sincronica'])[1 + (n % 2)],
            (ARRAY['gasolina', 'diesel', 'hibrido', 'electrico'])[1 + (n % 4)],
            (ARRAY['Caracas', 'Valencia', 'Maracaibo', 'Barquisimeto', 'Lechería', 'Mérida'])[1 + (n % 6)],
            (ARRAY['Blanco', 'Plata', 'Negro', 'Gris', 'Azul', 'Rojo'])[1 + (n % 6)],
            'Vehículo verificado en AutoSelect VE. Mantenimiento al día, título 2-1 listo para firmar. Lote #' || n,
            'https://images.autoselect.ve/cars/' || (1 + (n % 20)) || '.webp',
            (ARRAY['disponible', 'disponible', 'disponible', 'reservado', 'vendido'])[1 + (n % 5)],
            now() - (n || ' minutes')::interval
     FROM generate_series(1, $2::int) AS n`,
    [TOTAL_USERS, TOTAL],
  );

  // 3. Especificaciones técnicas extendidas (10.000 registros)
  await client.query(
    `INSERT INTO vehicle_specs (vehicle_id, category, spec_value)
     SELECT n,
            (ARRAY['Motor', 'Aire Acondicionado', 'Tapicería', 'Seguridad'])[1 + (n % 4)],
            (ARRAY['2.0L 4 Cilindros', 'Enfriando al 100%', 'Cuero original', 'Frenos ABS + 4 Airbags'])[1 + (n % 4)]
     FROM generate_series(1, $1::int) AS n`,
    [TOTAL],
  );

  // 4. Favoritos (relación N:M users <-> vehicles: 2.000 registros)
  await client.query(
    `INSERT INTO favorites (user_id, vehicle_id, created_at)
     SELECT 1 + (n % $1::int),
            n,
            now() - (n || ' minutes')::interval
     FROM generate_series(1, 2000) AS n`,
    [TOTAL_USERS],
  );

  // 5. Comparativas multicriterio (500 registros con pesos que suman 100)
  await client.query(
    `INSERT INTO comparisons (user_id, title, weight_price, weight_year, weight_mileage, created_at)
     SELECT 1 + (n % $1::int),
            'Comparativa de compra #' || n,
            40,
            30,
            30,
            now() - (n || ' minutes')::interval
     FROM generate_series(1, 500) AS n`,
    [TOTAL_USERS],
  );

  // 6. Vehículos dentro de cada comparativa (relación N:M comparisons <-> vehicles: 1.500 registros)
  await client.query(
    `INSERT INTO comparison_vehicles (comparison_id, vehicle_id, position)
     SELECT c,
            ((c * 3 + pos) % $1::int) + 1,
            pos
     FROM generate_series(1, 500) AS c
     CROSS JOIN generate_series(1, 3) AS pos`,
    [TOTAL],
  );

  // 7. Citas de inspección mecánica (1.000 registros)
  await client.query(
    `INSERT INTO appointments (vehicle_id, buyer_id, scheduled_at, location, status, notes, created_at)
     SELECT ((n * 9) % $2::int) + 1,
            1 + (n % $1::int),
            now() + ((1 + (n % 30)) || ' days')::interval,
            (ARRAY['C.C. Sambil Caracas', 'C.C. Metrópolis Valencia', 'C.C. Lago Mall Maracaibo', 'Taller Aliado Este'])[1 + (n % 4)],
            (ARRAY['pendiente', 'confirmada', 'cancelada', 'completada'])[1 + (n % 4)],
            'Revisión mecánica y escáner OBD-II solicitada por comprador #' || n,
            now() - (n || ' minutes')::interval
     FROM generate_series(1, 1000) AS n`,
    [TOTAL_USERS, TOTAL],
  );

  await client.query('COMMIT');
  console.log(`Listo: ${TOTAL.toLocaleString('es-VE')} vehículos de prueba y datos relacionados insertados.`);
} catch (error) {
  await client.query('ROLLBACK');
  console.error('No se pudieron cargar los datos:', (error as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}