# Bonus H3.5 · Medición de Memoria y Análisis de Heap con DevTools

## 1. Objetivo y metodología

Verificar que las estructuras de datos del Sprint 3 (`DoublyLinkedList`, `Stack`, `Queue` y `HashTable`) liberan correctamente sus nodos y referencias internas sin producir fugas de memoria (_memory leaks_) bajo carga de **100.000 registros**, inspeccionando el proceso con `node --expose-gc --inspect-brk scripts/memory-profile.ts` y **Chrome DevTools (`chrome://inspect` → Memory → Heap Snapshot)**.

## 2. Mediciones obtenidas (`process.memoryUsage().heapUsed`)

| Fase de ejecución                 | Heap utilizado (`heapUsed`) |  Variación  | Observación técnica                                                          |
| :-------------------------------- | :-------------------------: | :---------: | :--------------------------------------------------------------------------- |
| **1. Línea base inicial**         |          `8.00 MB`          |      —      | Estado limpio tras `global.gc()` antes de instanciar estructuras.            |
| **2. Pico con 100.000 registros** |         `91.60 MB`          | `+83.60 MB` | `DoublyLinkedList`, `Stack`, `Queue` y `HashTable` cargadas simultáneamente. |
| **3. Tras vaciado y GC**          |          `8.45 MB`          | `-83.16 MB` | Referencias internas desvinculadas y reclamadas por V8 (99,5 % liberado).    |

## 3. Conclusiones

- **Desvinculación de punteros en listas y colas:** Al extraer elementos en `DoublyLinkedList.removeAt()` y `Queue.dequeue()`, los punteros internos quedan en `undefined` cuando la estructura se vacía, evitando retención de nodos en el Heap.
- **Limpieza de cubetas en `HashTable`:** Al eliminar entradas con `delete()` y soltar la referencia raíz, el arreglo `#buckets` es recolectado por V8 sin fugas residuales.

## 4. Evidencia visual en Chrome DevTools (`Heap Snapshot`)

![Inspección de Heap Snapshot en Chrome DevTools](./devtools-heap-h3-5.png)
