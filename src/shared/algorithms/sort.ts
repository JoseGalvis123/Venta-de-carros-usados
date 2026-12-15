// Algoritmos de ordenamiento (Unidad 2 · épica E4).
// Contrato de la función de comparación (idéntico a Array.prototype.sort):
//   compare(a, b) < 0  → 'a' debe ubicarse antes que 'b'
//   compare(a, b) > 0  → 'b' debe ubicarse antes que 'a'
//   compare(a, b) = 0  → ambos elementos tienen igual prioridad
// Regla de inmutabilidad: todos devuelven un arreglo NUEVO sin alterar el original.

export type Compare<T> = (a: T, b: T) => number;

/**
 * EJEMPLO RESUELTO · Burbuja (Bubble Sort).
 * Complejidad: O(n²) en promedio y peor caso; O(n) en el mejor caso si ya está ordenado.
 * Sirve como línea base de comparación en el benchmark (H4.3).
 */
export function bubbleSort<T>(items: readonly T[], compare: Compare<T>): T[] {
  // Clonamos el arreglo de entrada para cumplir la regla de inmutabilidad
  const result = [...items];

  for (let end = result.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (compare(result[i] as T, result[i + 1] as T) > 0) {
        [result[i], result[i + 1]] = [result[i + 1] as T, result[i] as T];
        swapped = true;
      }
    }
    // Optimización de corte temprano: si no hubo intercambios, ya está ordenado
    if (!swapped) break;
  }
  return result;
}

/**
 * Función auxiliar de mezcla ordenada (fase "Conquistar / Combinar" de Mergesort).
 * Recibe dos subarreglos ya ordenados (`left` y `right`) y los fusiona en O(n).
 */
function merge<T>(left: readonly T[], right: readonly T[], compare: Compare<T>): T[] {
  const merged: T[] = [];
  let i = 0; // Puntero para recorrer el subarreglo izquierdo
  let j = 0; // Puntero para recorrer el subarreglo derecho

  while (i < left.length && j < right.length) {
    const leftItem = left[i] as T;
    const rightItem = right[j] as T;

    // CLAVE PARA LA DEFENSA (Estabilidad):
    // Usamos '<= 0' (menor o igual) en lugar de '< 0'.
    // Si dos elementos empatan (compare === 0), se toma primero el de la izquierda,
    // preservando el orden relativo original entre elementos equivalentes.
    if (compare(leftItem, rightItem) <= 0) {
      merged.push(leftItem);
      i++;
    } else {
      merged.push(rightItem);
      j++;
    }
  }

  // Vaciamos los elementos restantes de la mitad que no haya terminado
  while (i < left.length) {
    merged.push(left[i] as T);
    i++;
  }

  while (j < right.length) {
    merged.push(right[j] as T);
    j++;
  }

  return merged;
}

/**
 * Historia H4.1 · Mergesort (Ordenamiento por Mezcla).
 * Paradigma: Divide y vencerás.
 * Complejidad temporal: O(n log n) garantizado en todos los casos (mejor, promedio y peor).
 * Complejidad espacial: O(n) adicional para los subarreglos auxiliares.
 * Estabilidad: Sí, es estable.
 */
export function mergeSort<T>(items: readonly T[], compare: Compare<T>): T[] {
  // Caso base de la recursión: un arreglo de 0 o 1 elementos ya está ordenado
  if (items.length <= 1) {
    return [...items];
  }

  // Fase "Dividir": partimos el arreglo exactamente a la mitad en log₂(n) niveles
  const mid = Math.floor(items.length / 2);
  const left = mergeSort(items.slice(0, mid), compare);
  const right = mergeSort(items.slice(mid), compare);

  // Fase "Combinar": mezclamos ambas mitades ordenadas en tiempo lineal O(n)
  return merge(left, right, compare);
}

/**
 * Historia H4.1 · Quicksort (Ordenamiento Rápido).
 * Paradigma: Divide y vencerás con particionamiento en 3 vías (Dutch National Flag).
 * Complejidad temporal: O(n log n) en promedio; O(n) cuando todos los elementos son iguales.
 * Estabilidad: No es estable (al particionar alrededor de un pivote aleatorio).
 */
export function quickSort<T>(items: readonly T[], compare: Compare<T>): T[] {
  // Caso base de la recursión
  if (items.length <= 1) {
    return [...items];
  }

  // CLAVE PARA LA DEFENSA (Prevención de degradación O(n²)):
  // Si eligiéramos siempre el primer o último elemento como pivote, un arreglo
  // ya ordenado de 10.000 elementos crearía particiones desbalanceadas (0 y n-1),
  // degradándose a O(n²) y causando desbordamiento de pila (Stack Overflow).
  // Con un pivote aleatorio, la probabilidad de caer en el peor caso es despreciable.
  const pivotIndex = Math.floor(Math.random() * items.length);
  const pivot = items[pivotIndex] as T;

  // Partición en 3 vías: evita recursión innecesaria cuando hay muchos valores duplicados
  const less: T[] = [];    // Elementos estrictamente menores que el pivote
  const equal: T[] = [];   // Elementos equivalentes al pivote (no vuelven a ordenarse)
  const greater: T[] = []; // Elementos estrictamente mayores que el pivote

  for (const item of items) {
    const order = compare(item, pivot);
    if (order < 0) {
      less.push(item);
    } else if (order > 0) {
      greater.push(item);
    } else {
      equal.push(item);
    }
  }

  // Conectamos recursivamente los menores, los iguales ya resueltos y los mayores
  return [...quickSort(less, compare), ...equal, ...quickSort(greater, compare)];
}