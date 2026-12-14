// Pruebas unitarias de la Historia H5.2 · Log de operaciones con descriptores de archivo.
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { openOperationLog } from '../../src/shared/operation-log.ts';

describe('OperationLog con descriptores de archivo (H5.2)', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    // Limpia los directorios temporales creados durante cada prueba
    for (const dir of tempDirs.splice(0)) {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('abre un descriptor válido (fd > 0), escribe líneas JSON append-only y cierra el descriptor', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'oplog-'));
    tempDirs.push(dir);
    const logFile = path.join(dir, 'operaciones.log');

    // 1. Abrimos el log: el sistema operativo debe asignar un descriptor entero positivo
    const log = await openOperationLog(logFile);
    expect(typeof log.fd).toBe('number');
    expect(log.fd).toBeGreaterThan(0);

    // 2. Escribimos dos operaciones secuenciales
    await log.write({ action: 'POST', entity: 'vehicles' });
    await log.write({ action: 'DELETE', entity: 'vehicles', id: 42 });

    // 3. Cerramos el descriptor antes de leer y verificar el archivo en disco
    await log.close();

    const content = await readFile(logFile, 'utf8');
    const lines = content.trim().split('\n');
    expect(lines).toHaveLength(2);

    const first = JSON.parse(lines[0]!) as { timestamp: string; action: string; entity: string };
    const second = JSON.parse(lines[1]!) as {
      timestamp: string;
      action: string;
      entity: string;
      id: number;
    };

    expect(first.action).toBe('POST');
    expect(first.entity).toBe('vehicles');
    expect(typeof first.timestamp).toBe('string');

    expect(second.action).toBe('DELETE');
    expect(second.entity).toBe('vehicles');
    expect(second.id).toBe(42);
  });

  it('conserva registros previos al reabrir en modo append ("a") y rechaza escrituras tras close()', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'oplog-append-'));
    tempDirs.push(dir);
    const logFile = path.join(dir, 'operaciones.log');

    // Primera sesión de servidor
    const firstSession = await openOperationLog(logFile);
    await firstSession.write({ action: 'POST', entity: 'tasks' });
    await firstSession.close();

    // Segunda sesión: al abrir con bandera 'a' no debe sobrescribir la línea anterior
    const secondSession = await openOperationLog(logFile);
    await secondSession.write({ action: 'PUT', entity: 'tasks', id: 7 });
    await secondSession.close();

    // Intentar escribir después de cerrar el descriptor debe lanzar error
    await expect(secondSession.write({ action: 'POST', entity: 'tasks' })).rejects.toThrow(
      'OperationLog ya cerrado',
    );

    const lines = (await readFile(logFile, 'utf8')).trim().split('\n');
    expect(lines).toHaveLength(2);
  });
});