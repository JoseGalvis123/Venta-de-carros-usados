// Pruebas unitarias de ordenamiento y búsqueda (Unidad 2 · épica E4).
import { describe, expect, it } from 'vitest';
import { bubbleSort, mergeSort, quickSort } from '../../src/shared/algorithms/sort.ts';

// Comparador numérico ascendente estándar: negativo si a < b, positivo si a > b, cero si empatan
const byNumber = (a: number, b: number) => a - b;

describe('bubbleSort (ejemplo resuelto)', () => {
  it('ordena números de menor a mayor', () => {
    expect(bubbleSort([5, 3, 8, 1, 9, 2], byNumber)).toEqual([1, 2, 3, 5, 8, 9]);
  });

  it('no modifica el arreglo original', () => {
    const original = [3, 1, 2];
    bubbleSort(original, byNumber);
    expect(original).toEqual([3, 1, 2]);
  });

  it('maneja arreglos vacíos, de un elemento y con repetidos', () => {
    expect(bubbleSort([], byNumber)).toEqual([]);
    expect(bubbleSort([7], byNumber)).toEqual([7]);
    expect(bubbleSort([2, 1, 2, 1], byNumber)).toEqual([1, 1, 2, 2]);
  });

  it('ordena objetos por cualquier criterio', () => {
    const people = [{ name: 'Ana', age: 30 }, { name: 'Luis', age: 21 }];
    expect(bubbleSort(people, (a, b) => a.age - b.age).map((p) => p.name)).toEqual(['Luis', 'Ana']);
  });
});

describe('mergeSort (H4.1)', () => {
  it('ordena números de menor a mayor', () => {
    const original = [5, 3, 8, 1, 9, 2];
    expect(mergeSort(original, byNumber)).toEqual([1, 2, 3, 5, 8, 9]);
    // Verificamos inmutabilidad: el arreglo original no debe mutar
    expect(original).toEqual([5, 3, 8, 1, 9, 2]);
  });

  it('es estable: los elementos iguales conservan su orden original', () => {
    // (Prueba de estabilidad):
    // Registros con precios repetidos (10000 y 8000) pero distinto id de llegada.
    // Al ordenar por precio, el id=2 debe quedar antes que id=4, y el id=1 antes que id=3.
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
    // Oráculo de pruebas: comparamos nuestra implementación contra el sort nativo de V8
    const randomItems = Array.from({ length: 10_000 }, () => Math.floor(Math.random() * 100_000));
    const expected = [...randomItems].sort(byNumber);
    expect(mergeSort(randomItems, byNumber)).toEqual(expected);
  });
});

describe('quickSort (H4.1)', () => {
  it('ordena números de menor a mayor', () => {
    const original = [5, 3, 8, 1, 9, 2];
    expect(quickSort(original, byNumber)).toEqual([1, 2, 3, 5, 8, 9]);
    expect(original).toEqual([5, 3, 8, 1, 9, 2]);
  });

  it('no se degrada con un arreglo ya ordenado de 10.000 elementos', () => {
    // (Prueba contra el peor caso O(n²)):
    // Un arreglo ya ordenado es el peor escenario para un Quicksort ingenuo con pivote fijo.
    // Medimos el tiempo con performance.now() para demostrar que se mantiene en O(n log n).
    const alreadySorted = Array.from({ length: 10_000 }, (_, i) => i);
    const start = performance.now();
    const result = quickSort(alreadySorted, byNumber);
    const elapsedMs = performance.now() - start;

    expect(result).toEqual(alreadySorted);
    expect(elapsedMs).toBeLessThan(200);
  });
});

// Quedan pendientes como .todo hasta implementar la historia H4.2
describe('binarySearch (H4.2)', () => {
  it.todo('encuentra el índice de un elemento existente');
  it.todo('devuelve -1 si el elemento no está');
});