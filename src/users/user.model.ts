import { z } from 'zod';

export const UserRole = z.enum(['comprador', 'vendedor', 'concesionario']);
export type UserRole = z.infer<typeof UserRole>;

/** Datos validados para registrar o actualizar un usuario en AutoSelect VE. */
export const UserInput = z.object({
  fullName: z.string().trim().min(2, 'El nombre es obligatorio').max(100),
  email: z.string().email('Correo electrónico inválido').max(150),
  phone: z.string().trim().min(7, 'Teléfono inválido').max(25),
  role: UserRole.default('comprador'),
  city: z.string().trim().min(2, 'La ciudad es obligatoria').max(80),
});

export type UserInput = z.infer<typeof UserInput>;

/** Entidad User devuelta por la API REST (sin exponer password_hash). */
export type User = UserInput & {
  id: number;
  createdAt: string;
};