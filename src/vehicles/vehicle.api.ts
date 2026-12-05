import { request } from '../shared/http-client.ts';
import type { Vehicle } from './vehicle.model.ts';

export const vehicleApi = {
  list: () => request<Vehicle[]>('/vehicles'),
};
