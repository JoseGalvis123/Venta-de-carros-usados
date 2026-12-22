import { z } from 'zod';

// --- Roles de dominio de AutoSelect VE (base para H11.1 y futura autorización H11.2) ---
export const UserRole = z.enum(['comprador', 'vendedor', 'concesionario', 'admin']);
export type UserRole = z.infer<typeof UserRole>;

// --- Contrato base de perfil (reutilizado en altas/ediciones sin contraseña) ---
/** Datos validados para registrar o actualizar un usuario en AutoSelect VE. */
export const UserInput = z.object({
  fullName: z.string().trim().min(2, 'El nombre es obligatorio').max(100),
  // Normaliza a minúsculas para que el correo coincida en búsquedas y restricciones UNIQUE.
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido').max(150),
  phone: z.string().trim().min(7, 'Teléfono inválido').max(25),
  role: UserRole.default('comprador'),
  city: z.string().trim().min(2, 'La ciudad es obligatoria').max(80),
});

export type UserInput = z.infer<typeof UserInput>;

// --- Entidad pública de respuesta (nunca expone password_hash) ---
/** Entidad User devuelta por la API REST (sin exponer password_hash). */
export type User = UserInput & {
  id: number;
  createdAt: string;
};

// --- Esquema de registro (compone UserInput + contraseña en texto plano de entrada) ---
// Reutiliza UserInput para no duplicar reglas de nombre, correo, teléfono, rol y ciudad.
export const RegisterUserInput = UserInput.extend({
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(128, 'La contraseña excede el máximo permitido'),
});

export type RegisterUserInput = z.infer<typeof RegisterUserInput>;

// --- Esquema de login (extrae email desde RegisterUserInput para mantener 1 fuente de verdad) ---
export const LoginUserInput = z.object({
  email: RegisterUserInput.shape.email,
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

export type LoginUserInput = z.infer<typeof LoginUserInput>;

// --- Registro interno para autenticación (solo repositorio/servicio, nunca res.json) ---
export type UserAuthRecord = User & {
  passwordHash: string | null;
};