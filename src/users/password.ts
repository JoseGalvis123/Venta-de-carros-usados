// H11.1 · Hashing y verificación criptográfica con Argon2id (mismo perfil validado en runtime).
import argon2 from 'argon2';

// Deriva el tipo exacto del segundo parámetro de argon2.hash para evitar TS2694 en argon2@0.45.3.
type Argon2HashOptions = NonNullable<Parameters<typeof argon2.hash>[1]>;

// Parámetros validados en el equipo; raw: false garantiza salida en formato string codificado.
const ARGON2_OPTIONS: Argon2HashOptions = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
  raw: false,
};

// Genera un hash con salt único por usuario; nunca debe guardarse la contraseña original.
export async function hashPassword(plainPassword: string): Promise<string> {
  return argon2.hash(plainPassword, ARGON2_OPTIONS);
}

// Compara la contraseña entrante contra el hash almacenado usando verificación de Argon2.
export async function verifyPassword(
  passwordHash: string | null | undefined,
  plainPassword: string,
): Promise<boolean> {
  // Si el usuario viene de un seed antiguo sin hash, rechaza el login de forma segura.
  if (!passwordHash) return false;
  return argon2.verify(passwordHash, plainPassword);
}