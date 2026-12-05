import type { Appointment } from './appointment.model.ts';

export function renderAppointmentStatus(appointment: Appointment): string {
  return `Cita #${appointment.id} - ${appointment.status}`;
}
