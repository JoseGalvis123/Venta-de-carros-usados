// H11.1 · Fábrica del repositorio de usuarios (mantiene contrato existente + consultas de auth).
import type { Pool } from '../shared/db.ts';
import type { RegisterUserInput, User, UserAuthRecord } from './user.model.ts';

// --- Proyección pública compartida (nunca selecciona password_hash por defecto) ---
const PUBLIC_USER_COLUMNS = `
  id,
  full_name AS "fullName",
  email,
  phone,
  role,
  city,
  created_at::text AS "createdAt"
`;

// --- Interfaz interna de fila devuelta por PostgreSQL en consultas con hash ---
interface UserAuthRow extends User {
  passwordHash: string | null;
}

// --- Fábrica del repositorio (respeta Screaming Architecture y evita duplicar pools) ---
export function createUserRepository(pool: Pool) {
  return {
    // Healthcheck de conexión heredado del proyecto.
    async ping(): Promise<boolean> {
      const { rows } = await pool.query<{ ok: number }>('SELECT 1 AS ok');
      return rows[0]?.ok === 1;
    },

    // Busca usuario por correo normalizado sin exponer el hash (útil para validaciones/perfil).
    async findByEmail(email: string): Promise<User | null> {
      const normalizedEmail = email.trim().toLowerCase();
      const { rows } = await pool.query<User>(
        `SELECT ${PUBLIC_USER_COLUMNS}
         FROM users
         WHERE LOWER(email) = $1
         LIMIT 1`,
        [normalizedEmail],
      );
      return rows[0] ?? null;
    },

    // Lectura interna exclusiva para login: incluye password_hash para verificar con Argon2id.
    async findByEmailWithHash(email: string): Promise<UserAuthRecord | null> {
      const normalizedEmail = email.trim().toLowerCase();
      const { rows } = await pool.query<UserAuthRow>(
        `SELECT
           ${PUBLIC_USER_COLUMNS},
           password_hash AS "passwordHash"
         FROM users
         WHERE LOWER(email) = $1
         LIMIT 1`,
        [normalizedEmail],
      );
      return rows[0] ?? null;
    },

    // Inserta usuario con hash Argon2id ya calculado y devuelve solo la entidad pública User.
    async createWithPasswordHash(
      input: Omit<RegisterUserInput, 'password'> & { passwordHash: string },
    ): Promise<User> {
      const normalizedEmail = input.email.trim().toLowerCase();
      const { rows } = await pool.query<User>(
        `INSERT INTO users (full_name, email, phone, role, city, password_hash)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING ${PUBLIC_USER_COLUMNS}`,
        [
          input.fullName.trim(),
          normalizedEmail,
          input.phone.trim(),
          input.role,
          input.city.trim(),
          input.passwordHash,
        ],
      );
      return rows[0]!;
    },
  };
}

// --- Tipos exportados conservados para compatibilidad con rutas y pruebas ---
export type VehicleUserRepository = ReturnType<typeof createUserRepository>;
export type UserList = User[];