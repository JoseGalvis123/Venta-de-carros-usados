// ===================================================================================
// Bonus H5.4 · Comparativa experimental: Archivo plano (CSV en disco) vs. PostgreSQL
// ===================================================================================
// Objetivo: Medir en igualdad de condiciones (sobre los mismos 10.000 vehículos reales)
// la latencia promedio en milisegundos de 3 operaciones fundamentales:
//   1. Búsqueda filtrada por ciudad, marca y rango de precio + ordenamiento (ORDER BY).
//   2. Actualización puntual de 1 fila (reescritura completa en disco vs. UPDATE por PK).
//   3. Reporte agregado por vendedor (agrupación manual en RAM vs. INNER JOIN + GROUP BY).
//
// Ejecución desde la raíz del proyecto:
//   npm run bench:storage
// =====================================================================================

import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { createPool } from '../src/shared/db.ts';

/** Estructura en memoria que representa cada fila parseada desde el archivo plano CSV. */
type FlatVehicle = {
  id: number;
  sellerId: number;
  brand: string;
  model: string;
  year: number;
  priceUsd: number;
  city: string;
  status: string;
};

/** Número de repeticiones por prueba para calcular un promedio estable y evitar picos aislados. */
const ITERATIONS = 20;

/** Calcula el promedio en milisegundos redondeado a 3 decimales. */
function averageMs(samples: number[]): number {
  const sum = samples.reduce((acc, value) => acc + value, 0);
  return Number((sum / samples.length).toFixed(3));
}

async function main() {
  // Leemos la URL de conexión desde .env (--env-file-if-exists=.env) y la pasamos a createPool().
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('Falta la variable DATABASE_URL en .env');
}
const pool = createPool(databaseUrl);

  // Creamos un directorio temporal aislado en el sistema operativo para guardar el CSV
  // sin ensuciar el repositorio; se eliminará automáticamente en el bloque finally.
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'autoselect-h5-4-'));
  const csvPath = path.join(tempDir, 'vehicles_10k.csv');

  try {
    // ----------------------------------------------------------------------------
    // Preparación: Extraemos los 10.000 registros de PostgreSQL y volcamos el CSV
    // ----------------------------------------------------------------------------
    const { rows } = await pool.query<{
      id: number;
      seller_id: number;
      brand: string;
      model: string;
      year: number;
      price_usd: string;
      city: string;
      status: string;
    }>('SELECT id, seller_id, brand, model, year, price_usd, city, status FROM vehicles ORDER BY id ASC');

    if (rows.length === 0) {
      throw new Error('La tabla vehicles está vacía. Ejecuta primero: npm run seed');
    }

    // Construimos el archivo plano CSV con encabezado y 10.000 líneas serializadas.
    const header = 'id,seller_id,brand,model,year,price_usd,city,status';
    const lines = rows.map(
      (r) =>
        `${r.id},${r.seller_id},${r.brand},${r.model},${r.year},${r.price_usd},${r.city},${r.status}`,
    );
    const csvContent = `${header}\n${lines.join('\n')}\n`;
    await writeFile(csvPath, csvContent, 'utf8');

    // Calculamos el peso del archivo en KB y tomamos el ID del vehículo situado a la mitad
    // del catálogo (fila ~5.000) para probar una actualización puntual realista.
    const fileSizeKb = Number((Buffer.byteLength(csvContent, 'utf8') / 1024).toFixed(1));
    const targetId = rows[Math.floor(rows.length / 2)]!.id;

    // -----------------------------------------------------------------------------------------
    // Prueba 1: Búsqueda filtrada + ordenamiento (city='Caracas', brand='Toyota', 10k..25k USD)
    // -----------------------------------------------------------------------------------------
    // En un archivo plano NO existen índices B-Tree: para responder una consulta filtrada
    // debemos leer todo el archivo desde disco (I/O), dividir por líneas, parsear columnas
    // una por una (complejidad O(n)) y luego ordenar los resultados en memoria (O(k log k)).
    const flatSearchTimes: number[] = [];
    let flatMatches = 0;

    for (let i = 0; i < ITERATIONS; i++) {
      const t0 = performance.now();
      const raw = await readFile(csvPath, 'utf8');
      const parsed: FlatVehicle[] = [];
      const rawLines = raw.trim().split('\n');

      // Empezamos en idx = 1 para saltar la fila de encabezados del CSV.
      for (let idx = 1; idx < rawLines.length; idx++) {
        const cols = rawLines[idx]!.split(',');
        const priceUsd = Number(cols[5]);
        const city = cols[6]!;
        const brand = cols[2]!;

        if (city === 'Caracas' && brand === 'Toyota' && priceUsd >= 10000 && priceUsd <= 25000) {
          parsed.push({
            id: Number(cols[0]),
            sellerId: Number(cols[1]),
            brand,
            model: cols[3]!,
            year: Number(cols[4]),
            priceUsd,
            city,
            status: cols[7]!,
          });
        }
      }

      // Ordenamos ascendentemente por precio (equivalente a ORDER BY price_usd ASC).
      parsed.sort((a, b) => a.priceUsd - b.priceUsd);
      flatMatches = parsed.length;
      flatSearchTimes.push(performance.now() - t0);
    }

    // En PostgreSQL, la misma consulta aprovecha el índice compuesto creado en H10.5
    // (idx_vehicles_city_brand_price) sin leer las 9.835 filas que no cumplen el filtro.
    const pgSearchTimes: number[] = [];
    let pgMatches = 0;

    // Hacemos una consulta inicial de calentamiento ("warmup") para abrir la conexión TCP del pool.
    await pool.query('SELECT 1');

    for (let i = 0; i < ITERATIONS; i++) {
      const t0 = performance.now();
      const res = await pool.query(
        `SELECT id, brand, model, year, price_usd, city
         FROM vehicles
         WHERE city = 'Caracas' AND brand = 'Toyota' AND price_usd BETWEEN 10000 AND 25000
         ORDER BY price_usd ASC`,
      );
      pgMatches = res.rows.length;
      pgSearchTimes.push(performance.now() - t0);
    }

    // ----------------------------------------------------------------------------------
    // Prueba 2: Actualización puntual de 1 registro (reescritura completa vs. UPDATE PK)
    // ----------------------------------------------------------------------------------
    // En un archivo plano de longitud variable (CSV), modificar 1 solo campo obliga a
    // leer todo el archivo, alterar la línea en memoria y reescribir las 10.000 líneas
    // completas en disco, sin bloqueo de concurrencia ni garantías ACID.
    const flatUpdateTimes: number[] = [];
    for (let i = 0; i < ITERATIONS; i++) {
      const nextStatus = i % 2 === 0 ? 'reservado' : 'disponible';
      const t0 = performance.now();
      const raw = await readFile(csvPath, 'utf8');
      const rawLines = raw.trim().split('\n');

      for (let idx = 1; idx < rawLines.length; idx++) {
        const cols = rawLines[idx]!.split(',');
        if (Number(cols[0]) === targetId) {
          cols[7] = nextStatus;
          rawLines[idx] = cols.join(',');
          break;
        }
      }

      await writeFile(csvPath, `${rawLines.join('\n')}\n`, 'utf8');
      flatUpdateTimes.push(performance.now() - t0);
    }

    // En PostgreSQL, UPDATE ... WHERE id = $1 localiza la tupla directamente mediante el índice
    // de clave primaria (vehicles_pkey) y registra el cambio de forma atómica en el WAL.
    const pgUpdateTimes: number[] = [];
    for (let i = 0; i < ITERATIONS; i++) {
      const nextStatus = i % 2 === 0 ? 'reservado' : 'disponible';
      const t0 = performance.now();
      await pool.query('UPDATE vehicles SET status = $1 WHERE id = $2', [nextStatus, targetId]);
      pgUpdateTimes.push(performance.now() - t0);
    }

    // Dejamos el vehículo de prueba exactamente en su estado original ('disponible').
    await pool.query("UPDATE vehicles SET status = 'disponible' WHERE id = $1", [targetId]);

    // --------------------------------------------------------------------------------------
    // Prueba 3: Reporte agregado por vendedor (agrupación manual vs. INNER JOIN + GROUP BY)
    // --------------------------------------------------------------------------------------
    // En archivo plano debemos leer las 10.000 filas y acumular manualmente en un Map
    // (sin poder cruzar datos de la tabla users ni validar claves foráneas).
    const flatGroupTimes: number[] = [];
    for (let i = 0; i < ITERATIONS; i++) {
      const t0 = performance.now();
      const raw = await readFile(csvPath, 'utf8');
      const rawLines = raw.trim().split('\n');
      const totals = new Map<number, { count: number; sum: number }>();

      for (let idx = 1; idx < rawLines.length; idx++) {
        const cols = rawLines[idx]!.split(',');
        const sellerId = Number(cols[1]);
        const priceUsd = Number(cols[5]);
        const current = totals.get(sellerId) ?? { count: 0, sum: 0 };
        current.count += 1;
        current.sum += priceUsd;
        totals.set(sellerId, current);
      }

      flatGroupTimes.push(performance.now() - t0);
    }

    // En PostgreSQL, el motor relacional cruza users con vehicles (INNER JOIN) y calcula
    // COUNT y AVG en una sola pasada optimizada en C nativo (historia H10.4).
    const pgGroupTimes: number[] = [];
    for (let i = 0; i < ITERATIONS; i++) {
      const t0 = performance.now();
      await pool.query(
        `SELECT u.id, u.full_name, COUNT(v.id) AS total, ROUND(AVG(v.price_usd), 2) AS avg_price
         FROM users u
         INNER JOIN vehicles v ON v.seller_id = u.id
         GROUP BY u.id, u.full_name`,
      );
      pgGroupTimes.push(performance.now() - t0);
    }

    // ----------------------------------------------------
    // Presentación de resultados comparativos en consola
    // ----------------------------------------------------
    console.log('\n=== BENCHMARK H5.4: ARCHIVO PLANO (CSV) VS POSTGRESQL ===');
    console.log(`Registros evaluados: ${rows.length} | Tamaño CSV: ${fileSizeKb} KB | Iteraciones: ${ITERATIONS}`);
    console.log(`Coincidencias búsqueda: CSV=${flatMatches}, PostgreSQL=${pgMatches}\n`);
    console.table([
      {
        Operacion: '1. Búsqueda filtrada + ORDER BY',
        ArchivoPlano_ms: averageMs(flatSearchTimes),
        PostgreSQL_ms: averageMs(pgSearchTimes),
        FactorMejora: `${(averageMs(flatSearchTimes) / averageMs(pgSearchTimes)).toFixed(1)}x`,
      },
      {
        Operacion: '2. Actualización puntual (1 fila)',
        ArchivoPlano_ms: averageMs(flatUpdateTimes),
        PostgreSQL_ms: averageMs(pgUpdateTimes),
        FactorMejora: `${(averageMs(flatUpdateTimes) / averageMs(pgUpdateTimes)).toFixed(1)}x`,
      },
      {
        Operacion: '3. Reporte agregado (JOIN + GROUP BY)',
        ArchivoPlano_ms: averageMs(flatGroupTimes),
        PostgreSQL_ms: averageMs(pgGroupTimes),
        FactorMejora: `${(averageMs(flatGroupTimes) / averageMs(pgGroupTimes)).toFixed(1)}x`,
      },
    ]);
  } finally {
    // Limpiamos la carpeta temporal del CSV y cerramos limpiamente el pool de PostgreSQL.
    await rm(tempDir, { recursive: true, force: true });
    await pool.end();
  }
}

await main();