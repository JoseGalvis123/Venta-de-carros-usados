import type { Pool } from '../shared/db.ts';
import type {
  SellerInventoryReport,
  Vehicle,
  VehicleFuelType,
  VehicleInput,
  VehicleReservationInput,
  VehicleReservationResult,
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
// Historia H10.6 · Transacción atómica multi-tabla (vehicles + appointments + vehicle_specs):
    async reserveVehicle(
      vehicleId: number,
      input: VehicleReservationInput,
    ): Promise<
      | { ok: true; data: VehicleReservationResult }
      | { ok: false; code: 'NOT_FOUND' | 'NOT_AVAILABLE' }
    > {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // Paso 1 (Tabla vehicles): bloqueamos la fila con FOR UPDATE para evitar reservas concurrentes.
        const locked = await client.query<{ status: VehicleStatus }>(
          'SELECT status FROM vehicles WHERE id = $1 FOR UPDATE',
          [vehicleId],
        );
        const current = locked.rows[0];
        if (!current) {
          await client.query('ROLLBACK');
          return { ok: false, code: 'NOT_FOUND' };
        }
        if (current.status !== 'disponible') {
          await client.query('ROLLBACK');
          return { ok: false, code: 'NOT_AVAILABLE' };
        }

        const updatedVehicle = await client.query<VehicleRow>(
          `UPDATE vehicles
           SET status = 'reservado'
           WHERE id = $1
           RETURNING ${COLUMNS}`,
          [vehicleId],
        );

        // Paso 2 (Tabla appointments): agenda la inspección vinculada al comprador y al vehículo.
        const appointment = await client.query<{ id: number; scheduled_at: Date }>(
          `INSERT INTO appointments (vehicle_id, buyer_id, scheduled_at, location, status, notes)
           VALUES ($1, $2, $3, $4, 'confirmada', $5)
           RETURNING id, scheduled_at`,
          [vehicleId, input.buyerId, input.scheduledAt, input.location, input.notes],
        );

        // Paso 3 (Tabla vehicle_specs): guarda la trazabilidad de la reserva en las fichas técnicas.
        const specCategory = 'estado_reserva';
        const specValue = `Reservado para comprador #${input.buyerId} (cita #${appointment.rows[0]!.id})`;
        await client.query(
          `INSERT INTO vehicle_specs (vehicle_id, category, spec_value)
           VALUES ($1, $2, $3)
           ON CONFLICT (vehicle_id, category)
           DO UPDATE SET spec_value = EXCLUDED.spec_value`,
          [vehicleId, specCategory, specValue],
        );

        await client.query('COMMIT');

        return {
          ok: true,
          data: {
            vehicle: toVehicle(updatedVehicle.rows[0]!),
            appointmentId: appointment.rows[0]!.id,
            buyerId: input.buyerId,
            scheduledAt: appointment.rows[0]!.scheduled_at.toISOString(),
            location: input.location,
            specCategory,
            specValue,
          },
        };
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
  };
}

export type VehicleRepository = ReturnType<typeof createVehicleRepository>;