/// <reference types="node" />
// ============================================================================
// Bonus H3.5 · Perfilado de memoria (Heap) y verificación de liberación con V8
// ============================================================================
// Ejecutar de dos formas:
//   1. Reporte rápido en consola:
//      node --expose-gc scripts/memory-profile.ts
//   2. Inspección visual con Chrome DevTools (chrome://inspect):
//      node --expose-gc --inspect-brk scripts/memory-profile.ts
import { HashTable } from '../src/shared/structures/hash-table.ts';
import { DoublyLinkedList } from '../src/shared/structures/linked-list.ts';
import { Queue } from '../src/shared/structures/queue.ts';
import { Stack } from '../src/shared/structures/stack.ts';

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function forceGc(): void {
  if (typeof globalThis.gc === 'function') {
    globalThis.gc();
  }
}

const TOTAL_RECORDS = 100_000;

/**
 * Ejecuta la carga de 100.000 registros y vacía las 4 estructuras.
 * Al finalizar la función, las referencias locales salen de ámbito para que V8 libere el heap.
 */
function runWorkload(baselineHeap: number): number {
  const list = new DoublyLinkedList<{ id: number; plate: string }>();
  const stack = new Stack<number>();
  const queue = new Queue<number>();
  const table = new HashTable<{ model: string; price: number }>();

  for (let i = 0; i < TOTAL_RECORDS; i++) {
    list.append({ id: i, plate: `VE-${i}` });
    stack.push(i);
    queue.enqueue(i);
    table.set(`VE-${i}`, { model: `Modelo-${i % 25}`, price: 8000 + (i % 5000) });
  }

  const peakHeap = process.memoryUsage().heapUsed;
  console.log(`2. Pico con ${TOTAL_RECORDS.toLocaleString()} registros:   ${formatMb(peakHeap)}`);
  console.log(`   Incremento neto asignado:           +${formatMb(peakHeap - baselineHeap)}`);

  while (list.size > 0) list.removeAt(0);
  while (stack.size > 0) stack.pop();
  while (queue.size > 0) queue.dequeue();
  for (let i = 0; i < TOTAL_RECORDS; i++) table.delete(`VE-${i}`);

  return peakHeap;
}

forceGc();
const baselineHeap = process.memoryUsage().heapUsed;
console.log(`1. Línea base (Heap inicial):          ${formatMb(baselineHeap)}`);

const peakHeap = runWorkload(baselineHeap);

forceGc();
const afterGcHeap = process.memoryUsage().heapUsed;
console.log(`3. Tras vaciar y ejecutar GC:          ${formatMb(afterGcHeap)}`);
console.log(
  `   Memoria recuperada por V8:          ${formatMb(Math.max(0, peakHeap - afterGcHeap))}`,
);