// H11.1 · Rutas HTTP de registro y login usando el repositorio ya inyectado (sin crear pools aquí).
import { Router } from 'express';
import { LoginUserInput, RegisterUserInput } from './user.model.ts';
import type { VehicleUserRepository } from './user.repository.ts';
import { hashPassword, verifyPassword } from './password.ts';

export function createUserRouter(users: VehicleUserRepository): Router {
  const router = Router();

  // --- POST /api/users/register (valida, rechaza duplicados 409 y hashea con Argon2id) ---
  router.post('/register', async (req, res) => {
    const parsed = RegisterUserInput.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Datos de registro inválidos',
        details: parsed.error.flatten(),
      });
      return;
    }

 // Blindaje anti-escalada (H11.2): ignora cualquier `role` enviado en el body
  // (por ejemplo `admin`) y fuerza `'comprador'` en el registro público.
  const { fullName, email, phone, city, password } = parsed.data;
  const registrationRole = 'comprador' as const;
  const existing = await users.findByEmail(email);
  if (existing) {
    res.status(409).json({ error: 'El correo electrónico ya está registrado' });
    return;
  }

  try {
    const passwordHash = await hashPassword(password);
    // createWithPasswordHash retorna la entidad pública User sin exponer passwordHash.
    const user = await users.createWithPasswordHash({
      fullName,
      email,
      phone,
      role: registrationRole,
      city,
      passwordHash,
    });

      res.status(201).json({ user });
    } catch (err: unknown) {
      // Respaldo ante condición de carrera en restricción UNIQUE de PostgreSQL.
      const pgCode = (err as { code?: string })?.code;
      if (pgCode === '23505') {
        res.status(409).json({ error: 'El correo electrónico ya está registrado' });
        return;
      }
      res.status(500).json({ error: 'Error al registrar el usuario' });
    }
  });

  // --- POST /api/users/login (verificación anti-enumeración con 401 uniforme) ---
  router.post('/login', async (req, res) => {
    const parsed = LoginUserInput.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Credenciales inválidas' });
      return;
    }

    const { email, password } = parsed.data;
    const authUser = await users.findByEmailWithHash(email);
    const isValid = await verifyPassword(authUser?.passwordHash, password);

    if (!authUser || !isValid) {
      res.status(401).json({ error: 'Correo o contraseña incorrectos' });
      return;
    }

    // Proyección explícita para garantizar que passwordHash nunca salga en res.json().
    const { passwordHash: _omitted, ...user } = authUser;
    void _omitted;
    res.status(200).json({ user });
  });

  return router;
}