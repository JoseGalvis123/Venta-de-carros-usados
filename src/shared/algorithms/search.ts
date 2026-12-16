// Historia H4.2 · Búsqueda binaria O(log n) y búsqueda por texto en tiempo real (< 100 ms con 10.000 registros).
// Requisito de binarySearch: el arreglo `sorted` DEBE estar previamente ordenado
// con la misma función `compare` (por ejemplo, usando mergeSort o quickSort de H4.1).
import type { Compare } from './sort.ts';

/**
 * Historia H4.2 · Búsqueda binaria iterativa escrita a mano.
 * Complejidad temporal: O(log n) en el peor caso (con 10.000 elementos realiza como máximo 14 comparaciones).
 * Complejidad espacial: O(1) constante (al ser iterativa no consume pila de llamadas).
 *
 * @returns El índice (0..n-1) donde se encuentra `target`, o -1 si no existe.
 */
export function binarySearch<T>(sorted: readonly T[], target: T, compare: Compare<T>): number {
  let low = 0;
  let high = sorted.length - 1;

  while (low <= high) {
    // Calculamos el punto medio evitando desbordamiento de enteros (low + high)
    const mid = low + Math.floor((high - low) / 2);
    const current = sorted[mid] as T;
    const order = compare(current, target);

    if (order === 0) {
      // Coincidencia exacta encontrada
      return mid;
    }

    if (order < 0) {
      // El elemento del medio es menor que el buscado: descartamos la mitad izquierda
      low = mid + 1;
    } else {
      // El elemento del medio es mayor que el buscado: descartamos la mitad derecha
      high = mid - 1;
    }
  }

  return -1;
}

/**
 * Normaliza una cadena para búsquedas insensibles a mayúsculas y tildes (ej. "Mérida" -> "merida").
 */
export function normalizeSearchText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Historia H4.2 · Búsqueda por texto en tiempo real mientras el usuario escribe.
 * Recorre el listado en una única pasada lineal O(n) comparando contra el texto indexable
 * de cada registro, garantizando tiempos < 100 ms incluso con 10.000 registros en memoria.
 */
export function filterByText<T>(
  items: readonly T[],
  query: string,
  toSearchableText: (item: T) => string,
): T[] {
  const normalizedQuery = normalizeSearchText(query);

  // Si el campo está vacío, devolvemos una copia superficial sin filtrar
  if (normalizedQuery === '') {
    return [...items];
  }

  // Soportamos múltiples palabras (ej. "toyota caracas" exige que ambas aparezcan)
  const tokens = normalizedQuery.split(/\s+/);
  const matches: T[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i] as T;
    const haystack = normalizeSearchText(toSearchableText(item));

    let allTokensMatch = true;
    for (let t = 0; t < tokens.length; t++) {
      if (!haystack.includes(tokens[t] as string)) {
        allTokensMatch = false;
        break;
      }
    }

    if (allTokensMatch) {
      matches.push(item);
    }
  }

  return matches;
}