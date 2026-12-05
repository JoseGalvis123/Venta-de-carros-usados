import type { Pool } from '../shared/db.ts';
import type {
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
  };
}

export type VehicleRepository = ReturnType<typeof createVehicleRepository>;