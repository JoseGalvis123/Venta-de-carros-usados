// Registro mínimo (historia H2.2) ampliado con archivo de log y cierre ordenado (historia H6.1).
// `debug` solo escribe cuando DEBUG=true. En producción no debe aparecer ningún mensaje de depuración.

// Importa el módulo nativo de Node.js para manejar carpetas y archivos en disco
import fs from 'node:fs';
// Importa el módulo nativo de Node.js para construir rutas compatibles con Windows y Linux
import path from 'node:path';

// Determina si los mensajes de depuración están activos mediante variable de entorno
const debugEnabled = process.env.DEBUG === 'true';

// Construye la ruta absoluta a la carpeta "logs" en la raíz del proyecto
const logsDir = path.resolve(process.cwd(), 'logs');

// Si la carpeta "logs" no existe todavía, la crea automáticamente
if (!fs.existsSync(logsDir)) {
  // recursive: true evita errores si hiciera falta crear carpetas intermedias
  fs.mkdirSync(logsDir, { recursive: true });
}

// Construye la ruta completa al archivo físico "server.log"
const logFilePath = path.join(logsDir, 'server.log');

// Abre un flujo de escritura (stream) en modo "a" (append: agrega al final sin borrar lo previo)
const logStream = fs.createWriteStream(logFilePath, { flags: 'a' });

// Función auxiliar que devuelve la fecha y hora actual en formato estándar ISO
function stamp(): string {
  return new Date().toISOString();
}

// Función auxiliar que escribe una línea en el archivo de log si el stream sigue abierto
function writeToFile(line: string): void {
  // Verifica que el archivo no haya sido cerrado ni destruido antes de escribir
  if (!logStream.destroyed && logStream.writable) {
    logStream.write(`${line}\n`);
  }
}

// Objeto logger exportado (mantiene la misma interfaz de H2.2 para no romper otros archivos)
export const logger = {
  // Registra mensajes informativos en consola y en logs/server.log
  info(message: string): void {
    const line = `${stamp()} INFO  ${message}`;
    console.log(line);
    writeToFile(line);
  },

  // Registra errores en consola (stderr) y en logs/server.log
  error(message: string, error?: unknown): void {
    // Si llega un Error, extrae su mensaje para guardarlo en el archivo de texto
    const detail = error instanceof Error ? ` ${error.message}` : error ? ` ${String(error)}` : '';
    const line = `${stamp()} ERROR ${message}${detail}`;
    console.error(`${stamp()} ERROR ${message}`, error ?? '');
    writeToFile(line);
  },

  // Registra mensajes de depuración únicamente si DEBUG=true
  debug(message: string): void {
    if (debugEnabled) {
      const line = `${stamp()} DEBUG ${message}`;
      console.log(line);
      writeToFile(line);
    }
  },

  // Cierra el archivo de log esperando a que se vacíe en disco todo lo que esté pendiente
  close(): Promise<void> {
    return new Promise((resolve) => {
      // Si el stream ya está cerrado o destruido, resuelve de inmediato
      if (logStream.destroyed || logStream.closed) {
        resolve();
        return;
      }
      // end() termina de escribir lo pendiente y llama al callback cuando el archivo ya está cerrado
      logStream.end(() => {
        resolve();
      });
    });
  },
};