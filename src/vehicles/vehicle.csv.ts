// Historia H5.3 · Serialización y análisis (parser) de CSV para el inventario de vehículos.
// Implementado sin dependencias externas cumpliendo RFC 4180 (manejo de comillas dobles,
// comas internas en descripciones y saltos de línea CRLF/LF) + validación estricta con Zod.
import { z } from 'zod';
import {
  VehicleFuelType,
  VehicleInput,
  VehicleStatus,
  VehicleTransmission,
  type Vehicle,
} from './vehicle.model.ts';

/** Orden oficial de columnas en el archivo CSV de exportación e importación. */
export const VEHICLE_CSV_HEADERS = [
  'sellerId',
  'brand',
  'model',
  'year',
  'priceUsd',
  'mileageKm',
  'transmission',
  'fuelType',
  'city',
  'color',
  'description',
  'imageUrl',
  'status',
] as const;

const maxYear = new Date().getFullYear() + 1;

/**
 * Esquema Zod para filas provenientes de texto CSV:
 * Usa z.coerce.number() porque al leer texto todas las celdas llegan como string.
 */
const CsvVehicleRowSchema = z.object({
  sellerId: z.coerce.number().int().positive('sellerId debe ser entero positivo'),
  brand: z.string().trim().min(1, 'brand es obligatorio').max(60),
  model: z.string().trim().min(1, 'model es obligatorio').max(80),
  year: z.coerce.number().int().min(1950).max(maxYear),
  priceUsd: z.coerce.number().positive('priceUsd debe ser mayor a 0'),
  mileageKm: z.coerce.number().int().min(0, 'mileageKm no puede ser negativo'),
  transmission: VehicleTransmission,
  fuelType: VehicleFuelType,
  city: z.string().trim().min(1, 'city es obligatorio').max(80),
  color: z.string().trim().min(1, 'color es obligatorio').max(40),
  description: z.string().trim().default(''),
  imageUrl: z.string().trim().min(1, 'imageUrl es obligatorio'),
  status: VehicleStatus.default('disponible'),
});

/**
 * Escapa una celda individual según RFC 4180:
 * Si contiene comas, comillas o saltos de línea, la envuelve en comillas y duplica
 * cualquier comilla interna (" -> "").
 */
function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

/**
 * Convierte una lista de vehículos del inventario a texto CSV con encabezado.
 */
export function vehiclesToCsv(vehicles: readonly Vehicle[]): string {
  const headerLine = VEHICLE_CSV_HEADERS.join(',');
  const rows = vehicles.map((vehicle) =>
    VEHICLE_CSV_HEADERS.map((column) => escapeCsvCell(vehicle[column])).join(','),
  );
  return [headerLine, ...rows].join('\n');
}

/**
 * Divide un documento CSV completo en filas y celdas respetando campos entrecomillados.
 */
function parseCsvMatrix(csvText: string): string[][] {
  // Eliminamos BOM UTF-8 si Excel lo incluyó al exportar
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let insideQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i]!;
    const nextChar = cleanText[i + 1];

    if (insideQuotes) {
      if (char === '"' && nextChar === '"') {
        // Comilla escapada ("") dentro de texto entrecomillado
        currentCell += '"';
        i += 1;
      } else if (char === '"') {
        insideQuotes = false;
      } else {
        currentCell += char;
      }
      continue;
    }

    if (char === '"') {
      insideQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (char === '\r' && nextChar === '\n') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (char === '\n' || char === '\r') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  // Última celda/fila si el archivo no terminó en salto de línea
  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  // Ignora filas completamente vacías al final del archivo
  return rows.filter((row) => !(row.length === 1 && row[0]!.trim() === ''));
}

export type CsvImportResult =
  | { ok: true; items: VehicleInput[] }
  | { ok: false; errors: Array<{ row: number; message: string }> };

/**
 * Analiza y valida un texto CSV devolviendo los registros listos para insertar
 * o el detalle exacto por fila si hay columnas faltantes o datos inválidos.
 */
export function parseVehiclesCsv(csvText: string): CsvImportResult {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length === 0) {
    return { ok: false, errors: [{ row: 1, message: 'El archivo CSV está vacío' }] };
  }

  const headerRow = matrix[0]!.map((h) => h.trim());
  const missingHeaders = VEHICLE_CSV_HEADERS.filter((required) => !headerRow.includes(required));
  if (missingHeaders.length > 0) {
    return {
      ok: false,
      errors: [{ row: 1, message: `Faltan columnas obligatorias: ${missingHeaders.join(', ')}` }],
    };
  }

  // Mapea cada nombre de columna a su índice real en el archivo recibido
  const columnIndex = new Map<string, number>();
  headerRow.forEach((name, idx) => columnIndex.set(name, idx));

  const items: VehicleInput[] = [];
  const errors: Array<{ row: number; message: string }> = [];

  for (let lineIdx = 1; lineIdx < matrix.length; lineIdx++) {
    const cells = matrix[lineIdx]!;
    const humanRowNumber = lineIdx + 1;

    const rawRecord: Record<string, string> = {};
    for (const column of VEHICLE_CSV_HEADERS) {
      const idx = columnIndex.get(column)!;
      rawRecord[column] = (cells[idx] ?? '').trim();
    }

    // Si status viene vacío en el CSV, eliminamos la clave para que Zod aplique 'disponible'
    if (rawRecord['status'] === '') {
      delete rawRecord['status'];
    }

    const parsed = CsvVehicleRowSchema.safeParse(rawRecord);
    if (!parsed.success) {
      const detail = parsed.error.issues
        .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ');
      errors.push({ row: humanRowNumber, message: detail });
    } else {
      items.push(parsed.data);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, items };
}