import type { Pool } from '../shared/db.ts';
import type {
  SellerInventoryReport,
  Vehicle,
  VehicleFuelType,
  VehicleInput,
  VehicleStatus,
  VehicleTransmission,
} from './vehicle.model.ts';

type VehicleRow = {
  id: number;
  seller_id: number;
  brand: string;
  model: string;
  year: number;
  price_usd: string;
  mileage_km: number;
  transmission: VehicleTransmission;
  fuel_type: VehicleFuelType;
  city: string;
  color: string;
  description: string;
  image_url: string;
  status: VehicleStatus;
  created_at: Date;
};

type SellerReportRow = {
  seller_id: number;
  seller_name: string;
  seller_role: 'comprador' | 'vendedor' | 'concesionario';
  seller_city: string;
  total_vehicles: string;
  available_vehicles: string;
  average_price_usd: string;
  total_inventory_value_usd: string;
};

const COLUMNS = `
  id, seller_id, brand, model, year, price_usd, mileage_km,
  transmission, fuel_type, city, color, description, image_url, status, created_at
`;

function toVehicle(row: VehicleRow): Vehicle {
  return {
    id: row.id,
    sellerId: row.seller_id,
    brand: row.brand,
    model: row.model,
    year: row.year,
    priceUsd: Number(row.price_usd),
    mileageKm: row.mileage_km,
    transmission: row.transmission,
    fuelType: row.fuel_type,
    city: row.city,
    color: row.color,
    description: row.description,
    imageUrl: row.image_url,
    status: row.status,
    createdAt: row.created_at.toISOString(),
  };
}

export function createVehicleRepository(pool: Pool) {
  return {
    async list(): Promise<Vehicle[]> {
      const { rows } = await pool.query<VehicleRow>(
        `SELECT ${COLUMNS} FROM vehicles ORDER BY created_at DESC, id DESC LIMIT 500`,
      );
      return rows.map(toVehicle);
    },

    async findById(id: number): Promise<Vehicle | null> {
      const { rows } = await pool.query<VehicleRow>(
        `SELECT ${COLUMNS} FROM vehicles WHERE id = $1`,
        [id],
      );
      const row = rows[0];
      return row ? toVehicle(row) : null;
    },

    async create(input: VehicleInput): Promise<Vehicle> {
      const { rows } = await pool.query<VehicleRow>(
        `INSERT INTO vehicles (
           seller_id, brand, model, year, price_usd, mileage_km,
           transmission, fuel_type, city, color, description, image_url, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING ${COLUMNS}`,
        [
          input.sellerId,
          input.brand,
          input.model,
          input.year,
          input.priceUsd,
          input.mileageKm,
          input.transmission,
          input.fuelType,
          input.city,
          input.color,
          input.description,
          input.imageUrl,
          input.status,
        ],
      );
      return toVehicle(rows[0]!);
    },

    async update(id: number, input: VehicleInput): Promise<Vehicle | null> {
      const { rows } = await pool.query<VehicleRow>(
        `UPDATE vehicles
         SET seller_id = $2,
             brand = $3,
             model = $4,
             year = $5,
             price_usd = $6,
             mileage_km = $7,
             transmission = $8,
             fuel_type = $9,
             city = $10,
             color = $11,
             description = $12,
             image_url = $13,
             status = $14
         WHERE id = $1
         RETURNING ${COLUMNS}`,
        [
          id,
          input.sellerId,
          input.brand,
          input.model,
          input.year,
          input.priceUsd,
          input.mileageKm,
          input.transmission,
          input.fuelType,
          input.city,
          input.color,
          input.description,
          input.imageUrl,
          input.status,
        ],
      );
      const row = rows[0];
      return row ? toVehicle(row) : null;
    },

    async remove(id: number): Promise<boolean> {
      const result = await pool.query('DELETE FROM vehicles WHERE id = $1', [id]);
      return (result.rowCount ?? 0) > 0;
    },

    async getSellerInventoryReport(): Promise<SellerInventoryReport[]> {
      // Historia H10.4 · Consulta analítica con INNER JOIN + agregación GROUP BY:
      //  - INNER JOIN relaciona cada vehículo (vehicles.seller_id) con su propietario (users.id).
      //  - GROUP BY agrupa todas las filas por vendedor para calcular métricas consolidadas:
      //    COUNT(*) total, COUNT(*) FILTER (...) disponibles, AVG(price_usd) y SUM(price_usd).
      const { rows } = await pool.query<SellerReportRow>(
        `SELECT
           u.id AS seller_id,
           u.full_name AS seller_name,
           u.role AS seller_role,
           u.city AS seller_city,
           COUNT(v.id)::text AS total_vehicles,
           COUNT(v.id) FILTER (WHERE v.status = 'disponible')::text AS available_vehicles,
           COALESCE(ROUND(AVG(v.price_usd), 2), 0)::text AS average_price_usd,
           COALESCE(SUM(v.price_usd), 0)::text AS total_inventory_value_usd
         FROM users u
         INNER JOIN vehicles v ON v.seller_id = u.id
         GROUP BY u.id, u.full_name, u.role, u.city
         ORDER BY total_inventory_value_usd DESC, u.full_name ASC`,
      );

      return rows.map((row) => ({
        sellerId: row.seller_id,
        sellerName: row.seller_name,
        sellerRole: row.seller_role,
        sellerCity: row.seller_city,
        totalVehicles: Number(row.total_vehicles),
        availableVehicles: Number(row.available_vehicles),
        averagePriceUsd: Number(row.average_price_usd),
        totalInventoryValueUsd: Number(row.total_inventory_value_usd),
      }));
    },
  };
}

export type VehicleRepository = ReturnType<typeof createVehicleRepository>;