// H11.2 · Middleware de autenticación ligera y autorización por rol (RBAC).
// Diseñado para funcionar tanto con un req.user ya inyectado (p. ej. sesión/JWT futuro)
// como con cabeceras explícitas en pruebas/entornos internos (x-user-role / x-user-id).
import type { NextFunction, Request, Response } from 'express';
// Roles del dominio definidos localmente en shared para evitar
// que src/shared dependa de src/users (regla de Screaming Architecture).
export const AUTH_ROLES = ['comprador', 'vendedor', 'concesionario', 'admin'] as const;
export type AuthRole = (typeof AUTH_ROLES)[number];

const AUTH_ROLE_SET = new Set<string>(AUTH_ROLES);

function isAuthRole(value: string): value is AuthRole {
  return AUTH_ROLE_SET.has(value);
}

export interface AuthenticatedUser {
  id?: string;
  role: AuthRole;
}

// H11.2 · Extensión tipada de Request usando sintaxis de módulo ES2015
// (evita @typescript-eslint/no-namespace y mantiene req.authUser tipado).
declare module 'express-serve-static-core' {
  interface Request {
    authUser?: AuthenticatedUser;
  }
}

/**
 * Verifica que la petición tenga un usuario/rol identificado.
 * Si no hay identidad, responde 401 Unauthorized.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  // 1) Si un middleware previo ya pobló req.authUser, se respeta su identidad.
  if (req.authUser?.role) {
    next();
    return;
  }

  // 2) Lee el rol desde la cabecera de prueba/integración (H11.2).
  const headerRole = req.header('x-user-role');
  if (!headerRole) {
    res.status(401).json({ error: 'Autenticación requerida' });
    return;
  }

  // 3) Valida contra el conjunto local AUTH_ROLES (sin importar src/users) para no romper Screaming Architecture.
  if (!isAuthRole(headerRole)) {
    res.status(401).json({ error: 'Rol de autenticación inválido' });
    return;
  }

  // 4) Adjunta el usuario autenticado (y su id opcional si vino en x-user-id) para requireRole.
  const headerId = req.header('x-user-id');
  req.authUser = {
    role: headerRole,
    ...(headerId ? { id: headerId } : {}),
  };

  next();
}

/**
 * Exige que el usuario autenticado pertenezca a alguno de los roles permitidos.
 * Si está autenticado pero no tiene permiso, responde 403 Forbidden.
 */
export function requireRole(...allowedRoles: AuthRole[]) {  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Autenticación requerida' });
      return;
    }

    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({
        error: 'Acceso denegado: permisos insuficientes',
        requiredRoles: allowedRoles,
        currentRole: req.authUser.role,
      });
      return;
    }

    next();
  };
}