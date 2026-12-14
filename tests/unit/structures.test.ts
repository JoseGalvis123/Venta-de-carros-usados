// Pruebas unitarias de las estructuras de datos (épica E3).
import { describe, expect, it } from 'vitest';
import { DoublyLinkedList } from '../../src/shared/structures/linked-list.ts';

describe('DoublyLinkedList (H3.1)', () => {
  it('append y prepend agregan al final y al inicio', () => {
    const list = new DoublyLinkedList<string>();
    expect(list.size).toBe(0);
    expect(list.toArray()).toEqual([]);

    list.append('Toyota Corolla');
    list.append('Honda Civic');
    list.prepend('Ford Fiesta');

    expect(list.size).toBe(3);
    expect(list.toArray()).toEqual(['Ford Fiesta', 'Toyota Corolla', 'Honda Civic']);
  });

  it('removeAt elimina por posición y reconecta los vecinos', () => {
    const list = new DoublyLinkedList<number>();
    list.append(10);
    list.append(20);
    list.append(30);
    list.append(40);

    // Eliminar elemento intermedio (índice 1 -> 20)
    expect(list.removeAt(1)).toBe(20);
    expect(list.toArray()).toEqual([10, 30, 40]);

    // Eliminar cabeza (índice 0 -> 10)
    expect(list.removeAt(0)).toBe(10);
    expect(list.toArray()).toEqual([30, 40]);

    // Eliminar cola (índice 1 -> 40)
    expect(list.removeAt(1)).toBe(40);
    expect(list.toArray()).toEqual([30]);

    // Índice fuera de rango devuelve undefined
    expect(list.removeAt(-1)).toBeUndefined();
    expect(list.removeAt(5)).toBeUndefined();
    expect(list.size).toBe(1);
  });

  it('toArray recorre de inicio a fin', () => {
    const list = new DoublyLinkedList<number>();
    for (let i = 1; i <= 5; i++) list.append(i);
    expect(list.toArray()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('Queue (H3.3)', () => {
  it.todo('dequeue devuelve en el mismo orden en que entraron (FIFO)');
  it.todo('dequeue es O(1) con 100.000 elementos');
});

describe('HashTable (H3.4)', () => {
  it.todo('set y get guardan y recuperan por clave');
  it.todo('resuelve colisiones sin perder datos');
  it.todo('crece (rehash) al superar el factor de carga');
  it.todo('busca en tiempo constante promedio con 10.000 claves');
});