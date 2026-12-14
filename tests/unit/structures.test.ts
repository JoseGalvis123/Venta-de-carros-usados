// Pruebas unitarias de las estructuras de datos (épica E3).
// Vitest ejecuta cada bloque describe() e it() para verificar que las estructuras
// cumplan su contrato y complejidad sin depender de bases de datos ni de red.
import { describe, expect, it } from 'vitest';
import { HashTable } from '../../src/shared/structures/hash-table.ts';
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

    // Medimos exclusivamente el tiempo de enqueue y dequeue (sin sobrecarga de expect dentro del bucle)
    const start = performance.now();
    for (let i = 0; i < total; i++) {
      queue.enqueue(i);
    }
    expect(queue.size).toBe(total);

    let firstOut: number | undefined;
    let lastOut: number | undefined;
    for (let i = 0; i < total; i++) {
      const value = queue.dequeue();
      if (i === 0) firstOut = value;
      if (i === total - 1) lastOut = value;
    }
    const elapsedMs = performance.now() - start;

    expect(firstOut).toBe(0);
    expect(lastOut).toBe(total - 1);
    expect(queue.size).toBe(0);
    expect(queue.isEmpty()).toBe(true);
    // Con nodos enlazados (#head/#tail), 100.000 operaciones toman pocos milisegundos;
    // un arreglo con shift() O(n) tardaría varios segundos.
    expect(elapsedMs).toBeLessThan(2000);
  });
});

// ============================================================================
// Historia H3.4 · Pruebas de Tabla Hash con encadenamiento y rehash (HashTable<V>)
// ============================================================================
describe('HashTable (H3.4)', () => {
  it('set y get guardan y recuperan por clave', () => {
    const table = new HashTable<{ modelo: string; precio: number }>();

    // Estado inicial vacío
    expect(table.size).toBe(0);
    expect(table.has('ABC-123')).toBe(false);
    expect(table.get('ABC-123')).toBeUndefined();

    // Insertamos dos vehículos indexados por placa
    table.set('ABC-123', { modelo: 'Toyota Corolla 2018', precio: 11500 });
    table.set('XYZ-789', { modelo: 'Honda Civic 2019', precio: 13200 });

    expect(table.size).toBe(2);
    expect(table.has('ABC-123')).toBe(true);
    expect(table.get('ABC-123')).toEqual({ modelo: 'Toyota Corolla 2018', precio: 11500 });
    expect(table.get('XYZ-789')).toEqual({ modelo: 'Honda Civic 2019', precio: 13200 });

    // Actualizar una clave existente sobrescribe el valor sin duplicar size
    table.set('ABC-123', { modelo: 'Toyota Corolla 2018', precio: 10900 });
    expect(table.size).toBe(2);
    expect(table.get('ABC-123')?.precio).toBe(10900);

    // Eliminar una clave reduce size y deja de encontrarla
    expect(table.delete('ABC-123')).toBe(true);
    expect(table.delete('ABC-123')).toBe(false);
    expect(table.size).toBe(1);
    expect(table.has('ABC-123')).toBe(false);
  });

  it('resuelve colisiones sin perder datos', () => {
    // Forzamos una capacidad pequeña (8 cubetas) e insertamos 6 claves (factor 6/8 = 0.75, sin rehash)
    // Por principio del palomar, múltiples claves comparten cubeta pero ninguna se pierde
    const table = new HashTable<string>(8);
    const entries: Array<[string, string]> = [
      ['PLACA-01', 'Ford Fiesta'],
      ['PLACA-02', 'Chevrolet Aveo'],
      ['PLACA-03', 'Renault Logan'],
      ['PLACA-04', 'Hyundai Accent'],
      ['PLACA-05', 'Kia Rio'],
      ['PLACA-06', 'Nissan Sentra'],
    ];

    for (const [key, value] of entries) {
      table.set(key, value);
    }

    expect(table.size).toBe(6);
    for (const [key, value] of entries) {
      expect(table.get(key)).toBe(value);
    }

    // Borrar un elemento en medio de una cubeta colisionada mantiene intactos los vecinos
    expect(table.delete('PLACA-03')).toBe(true);
    expect(table.get('PLACA-03')).toBeUndefined();
    expect(table.get('PLACA-01')).toBe('Ford Fiesta');
    expect(table.get('PLACA-06')).toBe('Nissan Sentra');
  });

  it('crece (rehash) al superar el factor de carga', () => {
    // Capacidad inicial 8 -> el umbral 0.75 es 6 elementos. Al insertar el 7.º debe duplicar a 16
    const table = new HashTable<number>(8);
    expect(table.capacity).toBe(8);

    for (let i = 1; i <= 6; i++) {
      table.set(`VIN-${i}`, i * 100);
    }
    expect(table.capacity).toBe(8);

    // El 7.º elemento (7 / 8 = 0.875 > 0.75) dispara #rehash()
    table.set('VIN-7', 700);
    expect(table.capacity).toBe(16);
    expect(table.size).toBe(7);

    // Todas las claves reubicadas siguen accesibles tras cambiar el módulo de cubetas
    for (let i = 1; i <= 7; i++) {
      expect(table.get(`VIN-${i}`)).toBe(i * 100);
    }
  });

  it('busca en tiempo constante promedio con 10.000 claves', () => {
    const table = new HashTable<number>();
    const total = 10_000;

    for (let i = 0; i < total; i++) {
      table.set(`AUTO-${i}`, i);
    }
    expect(table.size).toBe(total);

    // Medimos 10.000 búsquedas consecutivas por clave
    const start = performance.now();
    for (let i = 0; i < total; i++) {
      expect(table.get(`AUTO-${i}`)).toBe(i);
    }
    const elapsedMs = performance.now() - start;

    // Gracias al rehash, 10.000 búsquedas toman unos pocos milisegundos
    expect(elapsedMs).toBeLessThan(250);
  });
});