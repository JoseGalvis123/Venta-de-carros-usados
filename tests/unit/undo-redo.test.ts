// Pruebas unitarias de la Historia H3.2: verifican el comportamiento LIFO
// (último en entrar, primero en salir) de las pilas de deshacer y rehacer.
import { describe, expect, it } from 'vitest';
import { UndoRedoManager } from '../../src/tasks/undo-redo.ts';

describe('UndoRedoManager (H3.2)', () => {
  it('registra acciones y permite deshacer (LIFO) y rehacer', () => {
    const manager = new UndoRedoManager();

    // Al iniciar, ambas pilas están vacías
    expect(manager.canUndo).toBe(false);
    expect(manager.canRedo).toBe(false);

    // Registramos dos acciones consecutivas en #undoStack
    manager.record({
      type: 'create',
      task: { id: 1, title: 'Revisar frenos', done: false, createdAt: '2026-12-14T00:00:00.000Z' },
    });
    manager.record({
      type: 'create',
      task: { id: 2, title: 'Cambiar aceite', done: false, createdAt: '2026-12-14T00:00:00.000Z' },
    });

    expect(manager.undoCount).toBe(2);
    expect(manager.canUndo).toBe(true);

    // popUndo debe devolver la última acción registrada ('Cambiar aceite') y moverla a #redoStack
    const last = manager.popUndo();
    expect(last?.task.title).toBe('Cambiar aceite');
    expect(manager.undoCount).toBe(1);
    expect(manager.redoCount).toBe(1);

    // popRedo debe devolverla desde #redoStack hacia #undoStack
    const redone = manager.popRedo();
    expect(redone?.task.title).toBe('Cambiar aceite');
    expect(manager.undoCount).toBe(2);
    expect(manager.redoCount).toBe(0);
  });

  it('limpia la pila de rehacer al registrar una nueva acción', () => {
    const manager = new UndoRedoManager();
    manager.record({
      type: 'create',
      task: { id: 1, title: 'Inspección', done: false, createdAt: '2026-12-14T00:00:00.000Z' },
    });

    // Deshacemos para llenar #redoStack
    manager.popUndo();
    expect(manager.canRedo).toBe(true);

    // Al realizar una acción nueva se descarta el historial futuro de #redoStack
    manager.record({
      type: 'create',
      task: { id: 2, title: 'Alineación', done: false, createdAt: '2026-12-14T00:00:00.000Z' },
    });
    expect(manager.canRedo).toBe(false);
    expect(manager.redoCount).toBe(0);
  });
});