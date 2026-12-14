// Historia H3.2 · Pila (Stack) para deshacer (Ctrl+Z) y rehacer (Ctrl+Y) acciones en la interfaz.
import { Stack } from '../shared/structures/stack.ts';
import type { Task } from './task.model.ts';

export type TaskAction =
  | { type: 'create'; task: Task }
  | { type: 'toggle'; task: Task; previousDone: boolean; nextDone: boolean }
  | { type: 'delete'; task: Task };

export class UndoRedoManager {
  readonly #undoStack = new Stack<TaskAction>();
  readonly #redoStack = new Stack<TaskAction>();

  /** Registra una acción nueva en la pila de deshacer y limpia la de rehacer. */
  record(action: TaskAction): void {
    this.#undoStack.push(action);
    this.#redoStack.clear();
  }

  /** Extrae la última acción para deshacerla y la mueve a la pila de rehacer. */
  popUndo(): TaskAction | undefined {
    const action = this.#undoStack.pop();
    if (action !== undefined) {
      this.#redoStack.push(action);
    }
    return action;
  }

  /** Extrae la última acción deshecha para rehacerla y la devuelve a la pila de deshacer. */
  popRedo(): TaskAction | undefined {
    const action = this.#redoStack.pop();
    if (action !== undefined) {
      this.#undoStack.push(action);
    }
    return action;
  }

  get canUndo(): boolean {
    return !this.#undoStack.isEmpty();
  }

  get canRedo(): boolean {
    return !this.#redoStack.isEmpty();
  }

  get undoCount(): number {
    return this.#undoStack.size;
  }

  get redoCount(): number {
    return this.#redoStack.size;
  }
}