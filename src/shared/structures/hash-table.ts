// Historia H3.4 · Tabla Hash (HashTable<V>) con encadenamiento y redimensionamiento (rehash).
// No usa Map ni objetos como diccionario: gestiona directamente un arreglo de cubetas (buckets)
// para lograr inserción, búsqueda y eliminación en tiempo constante promedio O(1).

/** Par [clave, valor] almacenado dentro de cada cubeta para resolver colisiones. */
type BucketEntry<V> = [key: string, value: V];

export class HashTable<V> {
  // Capacidad inicial recomendada (potencia de 2) y umbral máximo de ocupación (75%)
  static readonly #INITIAL_CAPACITY = 64;
  static readonly #MAX_LOAD_FACTOR = 0.75;

  // Arreglo de cubetas: cada posición guarda una lista de pares [clave, valor]
  #buckets: Array<Array<BucketEntry<V>>>;
  // Contador total de claves almacenadas para que size sea O(1)
  #size = 0;

  constructor(initialCapacity = HashTable.#INITIAL_CAPACITY) {
    const capacity = Math.max(8, initialCapacity);
    this.#buckets = Array.from({ length: capacity }, () => []);
  }

  /**
   * Función hash polinómica (DJB2 / base 31):
   * Convierte una clave de texto (ej. placa o VIN de vehículo) en un índice válido
   * dentro del rango [0, bucketCount - 1].
   */
  #hash(key: string, bucketCount = this.#buckets.length): number {
    let hash = 5381;
    for (let i = 0; i < key.length; i++) {
      // Multiplicación por 33 (hash * 33 ^ charCode) usando desplazamiento de bits de 32 bits
      hash = ((hash << 5) + hash) ^ key.charCodeAt(i);
    }
    // >>> 0 fuerza un entero sin signo positivo antes de aplicar el módulo (%)
    return (hash >>> 0) % bucketCount;
  }

  /**
   * Duplica el tamaño del arreglo de cubetas y reubica todas las entradas existentes
   * recalculando su índice hash con la nueva capacidad (se dispara si size / capacity > 0.75).
   */
  #rehash(): void {
    const oldBuckets = this.#buckets;
    const newCapacity = oldBuckets.length * 2;
    this.#buckets = Array.from({ length: newCapacity }, () => []);

    for (const bucket of oldBuckets) {
      for (const [key, value] of bucket) {
        const newIndex = this.#hash(key, newCapacity);
        this.#buckets[newIndex]!.push([key, value]);
      }
    }
  }

  /**
   * Inserta o actualiza el valor asociado a una clave en tiempo promedio O(1).
   * Si la clave ya existe en la cubeta (colisión o actualización), sobrescribe su valor.
   */
  set(key: string, value: V): void {
    const index = this.#hash(key);
    const bucket = this.#buckets[index]!;

    // Recorremos solo la pequeña lista de esa cubeta por si la clave ya estaba registrada
    for (const entry of bucket) {
      if (entry[0] === key) {
        entry[1] = value;
        return;
      }
    }

    // Clave nueva: la agregamos al final de la cubeta e incrementamos #size
    bucket.push([key, value]);
    this.#size += 1;

    // Si el factor de carga supera 0.75, duplicamos capacidad para evitar cadenas largas
    if (this.#size / this.#buckets.length > HashTable.#MAX_LOAD_FACTOR) {
      this.#rehash();
    }
  }

  /**
   * Recupera el valor asociado a una clave en tiempo promedio O(1).
   * Devuelve undefined si la clave no existe.
   */
  get(key: string): V | undefined {
    const index = this.#hash(key);
    const bucket = this.#buckets[index]!;

    for (const [entryKey, entryValue] of bucket) {
      if (entryKey === key) {
        return entryValue;
      }
    }
    return undefined;
  }

  /** Verifica si una clave existe en la tabla hash. Complejidad promedio: O(1). */
  has(key: string): boolean {
    return this.get(key) !== undefined;
  }

  /**
   * Elimina una clave de su cubeta en tiempo promedio O(1).
   * Devuelve true si existía y fue eliminada, o false si no se encontró.
   */
  delete(key: string): boolean {
    const index = this.#hash(key);
    const bucket = this.#buckets[index]!;

    for (let i = 0; i < bucket.length; i++) {
      if (bucket[i]![0] === key) {
        bucket.splice(i, 1);
        this.#size -= 1;
        return true;
      }
    }
    return false;
  }

  /** Devuelve la cantidad total de claves almacenadas. Complejidad: O(1). */
  get size(): number {
    return this.#size;
  }

  /** Devuelve la capacidad actual de cubetas (útil para verificar el rehash en pruebas). */
  get capacity(): number {
    return this.#buckets.length;
  }
}
