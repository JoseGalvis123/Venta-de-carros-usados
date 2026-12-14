// Pruebas unitarias de las estructuras de datos (épica E3).
// Vitest ejecuta cada bloque describe() e it() para verificar que las estructuras
// cumplan su contrato y complejidad sin depender de bases de datos ni de red.
import { describe, expect, it } from 'vitest';
import { DoublyLinkedList } from '../../src/shared/structures/linked-list.ts';
import { Queue } from '../../src/shared/structures/queue.ts';

// ============================================================================
// Historia H3.1 · Pruebas de Lista Doblemente Enlazada (DoublyLinkedList<T>)
// ============================================================================
describe('DoublyLinkedList (H3.1)', () => {
  it('append y prepend agregan al final y al inicio', () => {
    // 1. Creamos una lista vacía y comprobamos estado inicial
    const list = new DoublyLinkedList<string>();
    expect(list.size).toBe(0);
    expect(list.toArray()).toEqual([]);

    // 2. append() engancha nodos al final (tail); prepend() engancha al inicio (head)
    list.append('Toyota Corolla');
    list.append('Honda Civic');
    list.prepend('Ford Fiesta');

    // 3. Verificamos el conteo total y el recorrido completo de cabeza a cola
    expect(list.size).toBe(3);
    expect(list.toArray()).toEqual(['Ford Fiesta', 'Toyota Corolla', 'Honda Civic']);
  });

  it('removeAt elimina por posición y reconecta los vecinos', () => {
    // Preparamos una lista con 4 nodos: [10 <-> 20 <-> 30 <-> 40]
    const list = new DoublyLinkedList<number>();
    list.append(10);
    list.append(20);
    list.append(30);
    list.append(40);

    // Caso 1: Eliminar elemento intermedio (índice 1 -> 20) y reconectar 10 <-> 30
    expect(list.removeAt(1)).toBe(20);
    expect(list.toArray()).toEqual([10, 30, 40]);

    // Caso 2: Eliminar cabeza (índice 0 -> 10) y mover el puntero head a 30
    expect(list.removeAt(0)).toBe(10);
    expect(list.toArray()).toEqual([30, 40]);

    // Caso 3: Eliminar cola (índice 1 -> 40) y mover el puntero tail a 30
    expect(list.removeAt(1)).toBe(40);
    expect(list.toArray()).toEqual([30]);

    // Caso 4: Índices fuera de rango (-1 o >= size) devuelven undefined sin alterar la lista
    expect(list.removeAt(-1)).toBeUndefined();
    expect(list.removeAt(5)).toBeUndefined();
    expect(list.size).toBe(1);
  });

  it('toArray recorre de inicio a fin', () => {
    // Verifica que los enlaces next permitan recorrer todos los nodos en orden
    const list = new DoublyLinkedList<number>();
    for (let i = 1; i <= 5; i++) list.append(i);
    expect(list.toArray()).toEqual([1, 2, 3, 4, 5]);
  });
});

// ============================================================================
// Historia H3.3 · Pruebas de Cola FIFO en tiempo constante O(1) (Queue<T>)
// ============================================================================
describe('Queue (H3.3)', () => {
  it('dequeue devuelve en el mismo orden en que entraron (FIFO)', () => {
    const queue = new Queue<string>();

    // Estado inicial vacío
    expect(queue.size).toBe(0);
    expect(queue.isEmpty()).toBe(true);
    expect(queue.peek()).toBeUndefined();
    expect(queue.dequeue()).toBeUndefined();

    // Encolamos tres turnos de prueba de manejo en orden de llegada
    queue.enqueue('Cliente 1 · Toyota Corolla');
    queue.enqueue('Cliente 2 · Honda Civic');
    queue.enqueue('Cliente 3 · Ford Fiesta');

    expect(queue.size).toBe(3);
    expect(queue.isEmpty()).toBe(false);
    // peek() consulta el frente sin extraerlo
    expect(queue.peek()).toBe('Cliente 1 · Toyota Corolla');
    expect(queue.size).toBe(3);

    // dequeue() extrae estrictamente en orden FIFO (primero en entrar, primero en salir)
    expect(queue.dequeue()).toBe('Cliente 1 · Toyota Corolla');
    expect(queue.dequeue()).toBe('Cliente 2 · Honda Civic');
    expect(queue.size).toBe(1);

    // Encolamos un turno adicional antes de vaciar por completo
    queue.enqueue('Cliente 4 · Chevrolet Aveo');
    expect(queue.dequeue()).toBe('Cliente 3 · Ford Fiesta');
    expect(queue.dequeue()).toBe('Cliente 4 · Chevrolet Aveo');

    // Al vaciarse la cola, size vuelve a 0 y los punteros quedan limpios
    expect(queue.size).toBe(0);
    expect(queue.isEmpty()).toBe(true);
    expect(queue.dequeue()).toBeUndefined();
  });

  it('dequeue es O(1) con 100.000 elementos', () => {
    const queue = new Queue<number>();
    const total = 100_000;

    // Medimos el tiempo de encolar y desencolar 100.000 elementos consecutivos
    const start = performance.now();
    for (let i = 0; i < total; i++) {
      queue.enqueue(i);
    }
    expect(queue.size).toBe(total);

    for (let i = 0; i < total; i++) {
      expect(queue.dequeue()).toBe(i);
    }
    const elapsedMs = performance.now() - start;

    expect(queue.size).toBe(0);
    expect(queue.isEmpty()).toBe(true);
    // Con nodos enlazados (#head/#tail), 100.000 operaciones toman pocos milisegundos;
    // un arreglo con shift() O(n) tardaría varios segundos.
    expect(elapsedMs).toBeLessThan(500);
  });
});

// ============================================================================
// Historia H3.4 · Pendiente para la siguiente historia (Tabla Hash con rehash)
// ============================================================================
describe('HashTable (H3.4)', () => {
  it.todo('set y get guardan y recuperan por clave');
  it.todo('resuelve colisiones sin perder datos');
  it.todo('crece (rehash) al superar el factor de carga');
  it.todo('busca en tiempo constante promedio con 10.000 claves');
});