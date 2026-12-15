// ============================================================================
// Pruebas unitarias · Historia H5.3 (Exportación e Importación CSV de vehículos)
// ============================================================================
// Vitest ejecuta estas pruebas sin necesidad de PostgreSQL ni servidor HTTP:
// valida directamente que vehiclesToCsv() y parseVehiclesCsv() cumplan RFC 4180
// y las reglas de validación de VehicleInput (Zod).
import { describe, expect, it } from 'vitest';
import { parseVehiclesCsv, vehiclesToCsv } from '../../src/vehicles/vehicle.csv.ts';
import type { Vehicle } from '../../src/vehicles/vehicle.model.ts';

// ----------------------------------------------------------------------------
// Datos de prueba (fixtures) con casos borde intencionales del estándar CSV:
// 1. Comas dentro de un campo de texto (description del vehículo 1).
// 2. Comillas dobles dentro de un campo de texto (model del vehículo 2).
// ----------------------------------------------------------------------------
const sampleVehicles: Vehicle[] = [
  {
    id: 1,
    sellerId: 10,
    brand: 'Toyota',
    model: 'Corolla GLi',
    year: 2018,
    priceUsd: 11500,
    mileageKm: 82000,
    transmission: 'automatica',
    fuelType: 'gasolina',
    city: 'Caracas',
    color: 'Plata',
    // Caso borde 1: contiene comas; debe exportarse entre comillas ("...") para no desplazar columnas
    description: 'Único dueño, cauchos nuevos, aire acondicionado',
    imageUrl: 'https://example.com/corolla.jpg',
    status: 'disponible',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 2,
    sellerId: 12,
    brand: 'Ford',
    // Caso borde 2: contiene comillas internas; debe escaparse duplicando comillas (""Titanium"")
    model: 'Fiesta "Titanium"',
    year: 2017,
    priceUsd: 8900,
    mileageKm: 95000,
    transmission: 'sincronica',
    fuelType: 'gasolina',
    city: 'Valencia',
    color: 'Azul',
    description: 'Mantenimiento al día',
    imageUrl: 'https://example.com/fiesta.jpg',
    status: 'reservado',
    createdAt: '2026-12-02T12:00:00.000Z',
  },
];

describe('Exportación e importación CSV de vehículos (H5.3)', () => {
  // --------------------------------------------------------------------------
  // Prueba 1: Ciclo completo de ida y vuelta (Exportar -> Importar)
  // --------------------------------------------------------------------------
  it('exporta a CSV escapando comas y comillas internas y vuelve a importar sin pérdida', () => {
    // 1. Serializamos los 2 vehículos de prueba a una cadena CSV
    const csv = vehiclesToCsv(sampleVehicles);
    const lines = csv.split('\n');
    // Debe haber 3 líneas exactas: 1 fila de encabezados + 2 filas de vehículos
    expect(lines).toHaveLength(3);

    // 2. Analizamos el texto CSV generado de vuelta a objetos validados con Zod
    const parsed = parseVehiclesCsv(csv);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    // 3. Verificamos que los números (coerced desde texto) y los caracteres especiales sigan intactos
    expect(parsed.items).toHaveLength(2);
    expect(parsed.items[0]).toMatchObject({
      sellerId: 10,
      brand: 'Toyota',
      model: 'Corolla GLi',
      year: 2018,
      priceUsd: 11500,
      mileageKm: 82000,
      description: 'Único dueño, cauchos nuevos, aire acondicionado',
      status: 'disponible',
    });
    expect(parsed.items[1]?.model).toBe('Fiesta "Titanium"');
    expect(parsed.items[1]?.status).toBe('reservado');
  });

  // --------------------------------------------------------------------------
  // Prueba 2: Validación fila por fila y reporte preciso de errores
  // --------------------------------------------------------------------------
  it('reporta el número de fila exacto cuando una celda tiene datos inválidos', () => {
    const invalidCsv = [
      // Fila 1: encabezados oficiales
      'sellerId,brand,model,year,priceUsd,mileageKm,transmission,fuelType,city,color,description,imageUrl,status',
      // Fila 2: registro válido
      '1,Honda,Civic,2019,12500,60000,automatica,gasolina,Caracas,Negro,Buen estado,https://example.com/civic.jpg,disponible',
      // Fila 3: registro inválido (year = 1800 < 1950 y priceUsd = -500 <= 0)
      '2,Chevrolet,Aveo,1800,-500,120000,sincronica,gasolina,Maracay,Blanco,Motor nuevo,https://example.com/aveo.jpg,',
    ].join('\n');

    const result = parseVehiclesCsv(invalidCsv);
    expect(result.ok).toBe(false);
    if (result.ok) return;

    // El parser debe señalar exactamente la fila 3 e indicar qué campos fallaron
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.row).toBe(3);
    expect(result.errors[0]?.message).toContain('year');
    expect(result.errors[0]?.message).toContain('priceUsd');
  });

  // --------------------------------------------------------------------------
  // Prueba 3: Protección contra archivos vacíos o con encabezados incompletos
  // --------------------------------------------------------------------------
  it('rechaza un CSV vacío o sin columnas obligatorias', () => {
    expect(parseVehiclesCsv('   ').ok).toBe(false);

    const missingCols = parseVehiclesCsv('brand,model\nToyota,Yaris');
    expect(missingCols.ok).toBe(false);
    if (!missingCols.ok) {
      expect(missingCols.errors[0]?.message).toContain('Faltan columnas obligatorias');
    }
  });
});