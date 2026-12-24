// Pantalla de la funcionalidad "tareas": TypeScript + DOM puro, sin framework.
// src/app/web/main.ts la arranca mediante startTaskView().
// Historia H3.2: integra historial Deshacer (Ctrl+Z) y Rehacer (Ctrl+Y) usando Stack<T>.
import { taskApi } from './task.api.ts';
import type { Task } from './task.model.ts';
import { UndoRedoManager } from './undo-redo.ts';

/** Busca un elemento del DOM por su ID y garantiza que exista con su tipo exacto. */
function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`No existe el elemento #${id}`);
  return element as T;
}

export function startTaskView(): void {
  // 1. Referencias a los elementos HTML definidos en src/app/web/index.html
  const form = byId<HTMLFormElement>('task-form');
  const titleInput = byId<HTMLInputElement>('task-title');
  const formError = byId<HTMLParagraphElement>('form-error');
  const list = byId<HTMLUListElement>('task-list');
  const count = byId<HTMLSpanElement>('task-count');
  const emptyState = byId<HTMLParagraphElement>('empty-state');
  const undoBtn = byId<HTMLButtonElement>('undo-btn');
  const redoBtn = byId<HTMLButtonElement>('redo-btn');
  const historyStatus = byId<HTMLParagraphElement>('history-status');

  // 2. Estado local de la vista y administrador de las dos pilas (undoStack y redoStack)
  let tasks: Task[] = [];
  let busy = false; // Evita que se disparen dos operaciones de red al mismo tiempo
  const history = new UndoRedoManager();

  /** Actualiza el estado habilitado/deshabilitado de los botones y el texto de estado. */
  function updateHistoryControls(message?: string): void {
    undoBtn.disabled = busy || !history.canUndo;
    redoBtn.disabled = busy || !history.canRedo;
    if (message !== undefined) {
      historyStatus.textContent = message;
    } else {
      historyStatus.textContent = `Pila deshacer: ${history.undoCount} · Pila rehacer: ${history.redoCount}`;
    }
  }

  /** Dibuja en el DOM la lista actual de tareas de forma segura contra XSS. */
  function render(): void {
    list.replaceChildren(
      ...tasks.map((task) => {
        const item = document.createElement('li');
        item.className = task.done ? 'task done' : 'task';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.checked = task.done;
        checkbox.id = `task-${task.id}`;
        checkbox.addEventListener('change', () => void toggle(task));

        const label = document.createElement('label');
        label.htmlFor = checkbox.id;
        // Se usa textContent en lugar de innerHTML para evitar inyección de HTML/XSS
        label.textContent = task.title;

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'link';
        remove.textContent = 'Eliminar';
        remove.setAttribute('aria-label', `Eliminar ${task.title}`);
        remove.addEventListener('click', () => void removeTask(task));

        item.append(checkbox, label, remove);
        return item;
      }),
    );
    count.textContent = `(${tasks.length})`;
    emptyState.hidden = tasks.length > 0;
    updateHistoryControls();
  }

  /** Carga inicial de tareas desde el backend (GET /api/tasks). */
  async function load(): Promise<void> {
    tasks = await taskApi.list();
    render();
  }

  /** Marca o desmarca una tarea y apila la acción en #undoStack. */
  async function toggle(task: Task): Promise<void> {
    const previousDone = task.done;
    const nextDone = !previousDone;
    const updated = await taskApi.update(task.id, { title: task.title, done: nextDone });
    tasks = tasks.map((t) => (t.id === updated.id ? updated : t));
    history.record({ type: 'toggle', task: updated, previousDone, nextDone });
    render();
  }

  /** Elimina una tarea en el backend y guarda su respaldo en #undoStack por si se deshace. */
  async function removeTask(task: Task): Promise<void> {
    await taskApi.remove(task.id);
    tasks = tasks.filter((t) => t.id !== task.id);
    history.record({ type: 'delete', task });
    render();
  }

  /**
   * Deshace la última acción (Ctrl+Z):
   * - Saca el tope de #undoStack (pop) y lo mueve a #redoStack (push).
   * - Ejecuta la operación inversa en la API (si se creó -> borra; si se borró -> recrea; si cambió -> revierte).
   */
  async function undo(): Promise<void> {
    if (busy || !history.canUndo) return;
    const action = history.popUndo();
    if (!action) return;

    busy = true;
    updateHistoryControls();
    try {
      if (action.type === 'create') {
        await taskApi.remove(action.task.id);
        tasks = tasks.filter((t) => t.id !== action.task.id);
      } else if (action.type === 'toggle') {
        const reverted = await taskApi.update(action.task.id, {
          title: action.task.title,
          done: action.previousDone,
        });
        action.task = reverted;
        tasks = tasks.map((t) => (t.id === reverted.id ? reverted : t));
      } else if (action.type === 'delete') {
        const recreated = await taskApi.create({
          title: action.task.title,
          done: action.task.done,
        });
        // Actualizamos la referencia con el nuevo ID asignado por la base de datos
        action.task = recreated;
        tasks = [recreated, ...tasks];
      }
      render();
      updateHistoryControls('Acción deshecha (Ctrl+Z)');
    } catch (error) {
      formError.textContent = error instanceof Error ? error.message : 'No se pudo deshacer';
    } finally {
      busy = false;
      updateHistoryControls();
    }
  }

  /**
   * Rehace la última acción deshecha (Ctrl+Y):
   * - Saca el tope de #redoStack (pop) y lo devuelve a #undoStack (push).
   * - Vuelve a aplicar la acción original en la API.
   */
  async function redo(): Promise<void> {
    if (busy || !history.canRedo) return;
    const action = history.popRedo();
    if (!action) return;

    busy = true;
    updateHistoryControls();
    try {
      if (action.type === 'create') {
        const recreated = await taskApi.create({
          title: action.task.title,
          done: action.task.done,
        });
        action.task = recreated;
        tasks = [recreated, ...tasks];
      } else if (action.type === 'toggle') {
        const reapplied = await taskApi.update(action.task.id, {
          title: action.task.title,
          done: action.nextDone,
        });
        action.task = reapplied;
        tasks = tasks.map((t) => (t.id === reapplied.id ? reapplied : t));
      } else if (action.type === 'delete') {
        await taskApi.remove(action.task.id);
        tasks = tasks.filter((t) => t.id !== action.task.id);
      }
      render();
      updateHistoryControls('Acción rehecha (Ctrl+Y)');
    } catch (error) {
      formError.textContent = error instanceof Error ? error.message : 'No se pudo rehacer';
    } finally {
      busy = false;
      updateHistoryControls();
    }
  }

  // 3. Eventos de clic en los botones de la interfaz
  undoBtn.addEventListener('click', () => void undo());
  redoBtn.addEventListener('click', () => void redo());

  // 4. Atajos de teclado globales: Ctrl+Z para deshacer y Ctrl+Y (o Ctrl+Shift+Z) para rehacer
  document.addEventListener('keydown', (event) => {
  // Evita el TypeError cuando un evento sintético o autocompletado no trae event.key como string.
  if (typeof event.key !== 'string') return;

  const withModifier = event.ctrlKey || event.metaKey;
  if (!withModifier) return;

  const key = event.key.toLowerCase();

    if (key === 'z' && !event.shiftKey) {
      if (!history.canUndo) return;
      event.preventDefault();
      void undo();
    } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
      if (!history.canRedo) return;
      event.preventDefault();
      void redo();
    }
  });

  // 5. Envío del formulario para crear una nueva tarea y apilarla en #undoStack
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    formError.textContent = '';
    try {
      const created = await taskApi.create({ title: titleInput.value, done: false });
      tasks = [created, ...tasks];
      history.record({ type: 'create', task: created });
      titleInput.value = '';
      render();
    } catch (error) {
      formError.textContent = error instanceof Error ? error.message : 'No se pudo guardar';
    }
  });

  load().catch(() => {
    formError.textContent = 'No se pudo conectar con la API. ¿Está corriendo `npm run dev`?';
  });
}