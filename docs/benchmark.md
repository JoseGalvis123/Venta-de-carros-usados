# Benchmark de Algoritmos de Ordenamiento — Historia H4.3

**Proyecto:** AutoSelect VE (`Venta-de-carros-usados`)  
**Comando ejecutado:** `npm run bench` (`node src/shared/algorithms/benchmark.ts`)  
**Implementaciones evaluadas:** `bubbleSort`, `mergeSort` y `quickSort` escritos a mano en `src/shared/algorithms/sort.ts`, comparados contra `Array.prototype.sort` nativo del motor V8.

---

## 1. Tabla de Resultados Experimentales

Medición con `performance.now()` sobre arreglos de números enteros aleatorios en rango `[0, 1.000.000)`:

| Tamaño de entrada ($n$) |    Burbuja ($O(n^2)$)    | Mergesort ($O(n \log n)$) | Quicksort ($O(n \log n)$ prom.) | `Array.prototype.sort` (V8 Timsort) |
| :---------------------- | :----------------------: | :-----------------------: | :-----------------------------: | :---------------------------------: |
| **1.000 elementos**     |        `19.6 ms`         |         `1.0 ms`          |            `2.2 ms`             |              `0.2 ms`               |
| **10.000 elementos**    |        `145.6 ms`        |         `4.9 ms`          |            `11.1 ms`            |              `2.1 ms`               |
| **100.000 elementos**   | `omitido` (~14.5 s est.) |         `49.8 ms`         |            `44.1 ms`            |              `30.0 ms`              |

### Evidencia de ejecución en terminal

![Ejecución de npm run bench en PowerShell](evidencias/h4-3-benchmark-consola.png)

---

## 2. Gráfica Comparativa de Crecimiento Temporal

### Comparativa visual (renderizada en GitHub)

```mermaid
xychart-beta
    title "Tiempo de ordenamiento por tamaño de entrada (ms) - Menor es mejor"
    x-axis ["1.000 elem.", "10.000 elem.", "100.000 elem."]
    y-axis "Tiempo (ms)" 0 --> 160
    bar "Burbuja O(n²)" [19.6, 145.6, 0]
    line "Mergesort O(n log n)" [1.0, 4.9, 49.8]
    line "Quicksort O(n log n)" [2.2, 11.1, 44.1]
    line "Array.prototype.sort" [0.2, 2.1, 30.0]
```
