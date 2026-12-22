-- H11.1 · Añade columna para almacenar contraseñas hasheadas con Argon2id (nunca en texto plano).
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS password_hash TEXT;