// Punto de entrada del frontend. Solo arranca las pantallas de cada funcionalidad;
// la lógica de cada una vive en su propia carpeta (src/tasks, src/vehicles…).
import { startTaskView } from '../../tasks/task.view.ts';
import { startVehicleView } from '../../vehicles/vehicle.view.ts';

startTaskView();
startVehicleView();