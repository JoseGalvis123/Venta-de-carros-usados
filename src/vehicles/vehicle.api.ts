import { request } from '../shared/http-client.ts';
import type { SellerInventoryReport, Vehicle } from './vehicle.model.ts';

export const vehicleApi = {
  list: () => request<Vehicle[]>('/vehicles'),
  getSellerReport: () => request<SellerInventoryReport[]>('/vehicles/reports/sellers'),
};