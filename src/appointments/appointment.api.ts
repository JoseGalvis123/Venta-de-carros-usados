import { request } from '../shared/http-client.ts';
import type { Appointment } from './appointment.model.ts';

export const appointmentApi = {
  list: () => request<Appointment[]>('/appointments'),
};
