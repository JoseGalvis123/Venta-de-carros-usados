// Pruebas unitarias de ordenamiento y búsqueda (Unidad 2 · épica E4).
// Valida tanto los algoritmos de ordenamiento (H4.1) como los de búsqueda (H4.2),
// asegurando corrección funcional, inmutabilidad, estabilidad y rendimiento < 100 ms.
import { describe, expect, it } from 'vitest';
import { binarySearch, filterByText } from '../../src/shared/algorithms/search.ts';
import { bubbleSort, mergeSort, quickSort } from '../../src/shared/algorithms/sort.ts';

// Función comparadora numérica estándar:
//   - Negativo (< 0): 'a' va antes que 'b'
//   - Positivo (> 0): 'b' va antes que 'a'
//   - Cero     (= 0): ambos elementos tienen igual prioridad
const byNumber = (a: number, b: number) => a - b;

// ============================================================================
// LÍNEA BASE: BUBBLE SORT (O(n²)) - Referencia para comparar en el benchmark
// ============================================================================
describe('bubbleSort (ejemplo resuelto)', () => {
  it('ordena números de menor a mayor', () => {
    expect(bubbleSort([5, 3, 8, 1, 9, 2], byNumber)).toEqual([1, 2, 3, 5, 8, 9]);
  });

  it('no modifica el arreglo original', () => {
    // Prueba de inmutabilidad: el arreglo de entrada debe permanecer intacto
    const original = [3, 1, 2];
    bubbleSort(original, byNumber);
    expect(original).toEqual([3, 1, 2]);
  });

  it('maneja arreglos vacíos, de un elemento y con repetidos', () => {
    // Casos borde (edge cases) fundamentales en cualquier algoritmo de ordenamiento
    expect(bubbleSort([], byNumber)).toEqual([]);
    expect(bubbleSort([7], byNumber)).toEqual([7]);
    expect(bubbleSort([2, 1, 2, 1], byNumber)).toEqual([1, 1, 2, 2]);
  });

  it('ordena objetos por cualquier criterio', () => {
    // Demuestra polimorfismo paramétrico <T>: funciona con objetos complejos usando un comparador custom
    const people = [{ name: 'Ana', age: 30 }, { name: 'Luis', age: 21 }];
    expect(bubbleSort(people, (a, b) => a.age - b.age).map((p) => p.name)).toEqual(['Luis', 'Ana']);
  });
});

// ============================================================================
// HISTORIA H4.1: MERGESORT (O(n log n) garantizado y estable)
// ============================================================================
describe('mergeSort (H4.1)', () => {
  it('ordena números de menor a mayor', () => {
    const original = [5, 3, 8, 1, 9, 2];
    expect(mergeSort(original, byNumber)).toEqual([1, 2, 3, 5, 8, 9]);
    // Verificamos que mergeSort devuelva una copia nueva sin mutar `original`
    expect(original).toEqual([5, 3, 8, 1, 9, 2]);
  });

  it('es estable: los elementos iguales conservan su orden original', () => {
    // (Prueba de estabilidad):
    // Tenemos dos vehículos con precio 10000 (id=1 e id=3) y dos con precio 8000 (id=2 e id=4).
    // Como merge() usa `compare(left, right) <= 0`, al ordenar por precio debe respetar
    // su orden relativo de llegada: primero id=2 antes que id=4, y luego id=1 antes que id=3.
    const records = [
      { id: 1, price: 10000 },
      { id: 2, price: 8000 },
      { id: 3, price: 10000 },
      { id: 4, price: 8000 },
    ];
    const sorted = mergeSort(records, (a, b) => a.price - b.price);
    expect(sorted.map((r) => r.id)).toEqual([2, 4, 1, 3]);
  });

  it('da el mismo resultado que Array.prototype.sort con 10.000 números al azar', () => {
    // (Oráculo de pruebas / Property-based testing):
    // Generamos 10.000 números aleatorios y comparamos nuestra implementación manual contra
    // el método nativo del motor V8 (`Array.prototype.sort`) para garantizar exactitud a escala.
    const randomItems = Array.from({ length: 10_000 }, () => Math.floor(Math.random() * 100_000));
    const expected = [...randomItems].sort(byNumber);
    expect(mergeSort(randomItems, byNumber)).toEqual(expected);
  });
});

// ============================================================================
// HISTORIA H4.1: QUICKSORT (O(n log n) promedio con pivote aleatorio y 3 vías)
// ============================================================================
describe('quickSort (H4.1)', () => {
  it('ordena números de menor a mayor', () => {
    const original = [5, 3, 8, 1, 9, 2];
    expect(quickSort(original, byNumber)).toEqual([1, 2, 3, 5, 8, 9]);
    expect(original).toEqual([5, 3, 8, 1, 9, 2]);
  });

  it('no se degrada con un arreglo ya ordenado de 10.000 elementos', () => {
    // (Resistencia al peor caso O(n²)):
    // Un arreglo ya ordenado [0, 1, 2, ..., 9999] es el peor caso clásico para un Quicksort
    // que elige siempre el primer o último elemento como pivote (causaría Stack Overflow).
    // Gracias al pivote aleatorio y la partición en 3 vías, se resuelve en < 200 ms.
    const alreadySorted = Array.from({ length: 10_000 }, (_, i) => i);
    const start = performance.now();
    const result = quickSort(alreadySorted, byNumber);
    const elapsedMs = performance.now() - start;

    expect(result).toEqual(alreadySorted);
    expect(elapsedMs).toBeLessThan(200);
  });
});

// ============================================================================
// HISTORIA H4.2: BÚSQUEDA BINARIA O(log n) Y BÚSQUEDA POR TEXTO (< 100 ms)
// ============================================================================
describe('binarySearch y búsqueda por texto (H4.2)', () => {
  it('encuentra el índice de un elemento existente', () => {
    // (Casos límite de índices):
    // Probamos los tres puntos críticos de una ventana de búsqueda binaria:
    //   - Extremo izquierdo (índice 0 -> valor 10)
    //   - Centro exacto (índice 3 -> valor 55)
    //   - Extremo derecho (último índice 6 -> valor 100)
    const sorted = [10, 25, 40, 55, 70, 85, 100];
    expect(binarySearch(sorted, 10, byNumber)).toBe(0);
    expect(binarySearch(sorted, 55, byNumber)).toBe(3);
    expect(binarySearch(sorted, 100, byNumber)).toBe(6);
  });

  it('devuelve -1 si el elemento no está', () => {
    // (Condición de parada `low <= high`):
    // Probamos valores ausentes fuera del rango (5), intermedios entre elementos (42)
    // y sobre un arreglo vacío ([]), asegurando que el bucle termine sin ciclarse y retorne -1.
    const sorted = [10, 25, 40, 55, 70];
    expect(binarySearch(sorted, 5, byNumber)).toBe(-1);
    expect(binarySearch(sorted, 42, byNumber)).toBe(-1);
    expect(binarySearch([], 10, byNumber)).toBe(-1);
  });

  it('filtra por texto y ejecuta búsqueda binaria en 10.000 registros en menos de 100 ms', () => {
    // (Criterio de rendimiento H4.2):
    // Construimos un catálogo sintético de 10.000 vehículos ordenados ascendentemente por precio
    // (desde $4.000 hasta $53.995 en saltos de $5) para validar dos operaciones a escala:
    const catalog = Array.from({ length: 10_000 }, (_, i) => ({
      id: i + 1,
      brand: i % 2 === 0 ? 'Toyota' : 'Chevrolet',
      model: i % 3 === 0 ? 'Corolla' : 'Aveo',
      city: i % 5 === 0 ? 'Mérida' : 'Caracas',
      priceUsd: 4000 + i * 5,
    }));

    // 1. Búsqueda textual multi-token insensible a tildes y mayúsculas ('toyota merida' -> 'Mérida'):
    //    Recorre los 10.000 objetos en O(n) lineal y debe tardar menos de 100 ms.
    const startText = performance.now();
    const textMatches = filterByText(
      catalog,
      'toyota merida',
      (v) => `${v.brand} ${v.model} ${v.city}`,
    );
    const textElapsedMs = performance.now() - startText;

    expect(textMatches.length).toBeGreaterThan(0);
    expect(textElapsedMs).toBeLessThan(100);

    // 2. Búsqueda binaria exacta O(log n) por precio:
    //    El precio $29.000 corresponde exactamente al índice i = 5000 (4000 + 5000 * 5 = 29000).
    //    En 10.000 elementos encuentra la coincidencia en máximo 14 comparaciones (< 100 ms).
    const startBinary = performance.now();
    const foundIndex = binarySearch(
      catalog,
      { id: 0, brand: '', model: '', city: '', priceUsd: 29_000 },
      (a, b) => a.priceUsd - b.priceUsd,
    );
    const binaryElapsedMs = performance.now() - startBinary;

    expect(foundIndex).toBe(5000);
    expect(binaryElapsedMs).toBeLessThan(100);
  });
});