// Historia H3.3 · Cola FIFO (First-In, First-Out: primero en entrar, primero en salir).
// Diseñada con nodos enlazados y punteros directos al inicio (#head) y al final (#tail)
// para garantizar tiempo constante O(1) tanto en enqueue() como en dequeue().

/** Nodo interno que almacena un dato y la referencia al siguiente nodo en la fila. */
class QueueNode<T> {
  readonly value: T;
  next: QueueNode<T> | undefined;

  constructor(value: T) {
    this.value = value;
    this.next = undefined;
  }
}

export class Queue<T> {
  // Puntero al primer elemento de la fila (el próximo en salir con dequeue)
  #head: QueueNode<T> | undefined = undefined;
  // Puntero al último elemento de la fila (donde se enganchan los nuevos con enqueue)
  #tail: QueueNode<T> | undefined = undefined;
  // Contador mantenido al día para que size sea O(1) sin recorrer los nodos
  #size = 0;

  /**
   * Agrega un elemento al final de la cola en tiempo O(1).
   * No desplaza elementos existentes ni recorre la estructura.
   */
  enqueue(value: T): void {
    const newNode = new QueueNode(value);

    if (this.#tail === undefined) {
      // Caso 1: la cola estaba vacía; tanto el inicio como el final apuntan al nuevo nodo
      this.#head = newNode;
      this.#tail = newNode;
    } else {
      // Caso 2: enganchamos el nuevo nodo detrás del último actual y movemos #tail
      this.#tail.next = newNode;
      this.#tail = newNode;
    }

    this.#size += 1;
  }

  /**
   * Extrae y devuelve el primer elemento de la cola en tiempo O(1).
   * Devuelve undefined si la cola está vacía.
   */
  dequeue(): T | undefined {
    if (this.#head === undefined) {
      return undefined;
    }

    // Guardamos el valor del frente antes de mover el puntero
    const frontValue = this.#head.value;
    // Avanzamos el inicio al segundo nodo de la fila (en 1 sola operación)
    this.#head = this.#head.next;

    // Si al avanzar #head queda undefined, la cola quedó vacía: limpiamos #tail
    if (this.#head === undefined) {
      this.#tail = undefined;
    }

    this.#size -= 1;
    return frontValue;
  }

  /** Consulta el elemento que está al frente sin sacarlo de la cola. Complejidad: O(1). */
  peek(): T | undefined {
    return this.#head?.value;
  }

  /** Devuelve la cantidad de elementos actuales en la cola. Complejidad: O(1). */
  get size(): number {
    return this.#size;
  }

  /** Indica si la cola no tiene elementos. Complejidad: O(1). */
  isEmpty(): boolean {
    return this.#size === 0;
  }
}