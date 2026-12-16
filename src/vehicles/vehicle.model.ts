import { z } from 'zod';

const maxYear = new Date().getFullYear() + 1;

export const VehicleTransmission = z.enum(['automatica', 'sincronica']);
export type VehicleTransmission = z.infer<typeof VehicleTransmission>;

export const VehicleFuelType = z.enum(['gasolina', 'diesel', 'hibrido', 'electrico']);
export type VehicleFuelType = z.infer<typeof VehicleFuelType>;

export const VehicleStatus = z.enum(['disponible', 'reservado', 'vendido']);
export type VehicleStatus = z.infer<typeof VehicleStatus>;

/** Datos validados para crear o editar un vehículo en AutoSelect VE. */
export const VehicleInput = z.object({
  sellerId: z.number().int().positive('El vendedor es obligatorio'),
  brand: z.string().trim().min(1, 'La marca es obligatoria').max(60),
  model: z.string().trim().min(1, 'El modelo es obligatorio').max(80),
  year: z.number().int().min(1950).max(maxYear),
  priceUsd: z.number().positive('El precio debe ser mayor a 0'),
  mileageKm: z.number().int().min(0, 'El kilometraje no puede ser negativo'),
  transmission: VehicleTransmission,
  fuelType: VehicleFuelType,
  city: z.string().trim().min(1, 'La ciudad es obligatoria').max(80),
  color: z.string().trim().min(1, 'El color es obligatorio').max(40),
  description: z.string().trim().default(''),
  imageUrl: z.string().trim().min(1, 'La URL de imagen es obligatoria'),
  status: VehicleStatus.default('disponible'),
});

export type VehicleInput = z.infer<typeof VehicleInput>;

/** Entidad Vehicle devuelta por la API REST. */
export type Vehicle = {
  id: number;
  sellerId: number;
  brand: string;
  model: string;
  year: number;
  priceUsd: number;
  mileageKm: number;
  transmission: VehicleTransmission;
  fuelType: VehicleFuelType;
  city: string;
  color: string;
  description: string;
  imageUrl: string;
  status: VehicleStatus;
  createdAt: string;
};

/** Fila del reporte por vendedor/concesionario (H10.4 · JOIN + GROUP BY). */
export type SellerInventoryReport = {
  sellerId: number;
  sellerName: string;
  sellerRole: 'comprador' | 'vendedor' | 'concesionario';
  sellerCity: string;
  totalVehicles: number;
  availableVehicles: number;
  averagePriceUsd: number;
  totalInventoryValueUsd: number;
};

/** Esquema Zod para reservar un vehículo y agendar su cita en una transacción (H10.6). */
export const VehicleReservationInput = z.object({
  buyerId: z.number().int().positive(),
  scheduledAt: z.string().datetime({ message: 'Debe ser una fecha ISO 8601 válida' }),
  location: z.string().trim().min(3).max(160),
  notes: z.string().trim().max(500).default(''),
});

export type VehicleReservationInput = z.infer<typeof VehicleReservationInput>;

/** Resultado consolidado de la transacción multi-tabla (vehicles + appointments + vehicle_specs). */
export type VehicleReservationResult = {
  vehicle: Vehicle;
  appointmentId: number;
  buyerId: number;
  scheduledAt: string;
  location: string;
  specCategory: string;
  specValue: string;
};