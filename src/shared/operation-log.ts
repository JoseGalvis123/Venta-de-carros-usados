// Historia H5.2 · Log de operaciones con descriptores de archivo (Unidad 3).
// Implementa un registro "append-only" (solo se agrega al final) usando un FileHandle
// abierto una sola vez con 'node:fs/promises', evitando abrir y cerrar el archivo en cada petición.
import { mkdir, open, type FileHandle } from 'node:fs/promises';
import path from 'node:path';
import { logger } from './logger.ts';

export type OperationLogEntry = {
  action: string;
  entity: string;
  id?: number;
};

export type OperationLog = {
  /** Número de descriptor de archivo asignado por el sistema operativo (fd). */
  readonly fd: number;
  write(entry: OperationLogEntry): Promise<void>;
  close(): Promise<void>;
};

/**
 * Abre (o crea si no existe) el archivo de log en modo 'a' (append) y conserva
 * su descriptor de archivo (FileHandle) abierto hasta que se llame a close().
 */
export async function openOperationLog(filePath: string): Promise<OperationLog> {
  // Asegura que la carpeta destino (ej. data/) exista antes de pedir el descriptor al SO
  await mkdir(path.dirname(filePath), { recursive: true });

  // open(..., 'a') solicita al kernel un descriptor de archivo en modo solo-añadir
  const handle: FileHandle = await open(filePath, 'a');
  let closed = false;

  // Imprimimos handle.fd como pide la historia para observar el descriptor asignado por el SO
  logger.info(`Log de operaciones abierto en ${filePath} (fd=${handle.fd})`);

  return {
    get fd(): number {
      return handle.fd;
    },

    async write(entry: OperationLogEntry): Promise<void> {
      if (closed) {
        throw new Error('No se puede escribir en un OperationLog ya cerrado');
      }
      // Cada registro es una línea JSON independiente (formato JSON Lines) con marca de tiempo ISO
      const record = JSON.stringify({
        timestamp: new Date().toISOString(),
        ...entry,
      });
      await handle.write(`${record}\n`, null, 'utf8');
    },

    async close(): Promise<void> {
      if (closed) return;
      closed = true;
      // Libera el descriptor de archivo en la tabla del sistema operativo
      await handle.close();
      logger.info(`Descriptor de log cerrado correctamente (fd=${handle.fd})`);
    },
  };
}