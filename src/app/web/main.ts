import { startTaskView } from '../../tasks/task.view.ts';
import { startVehicleView } from '../../vehicles/vehicle.view.ts';

interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: 'comprador' | 'vendedor' | 'concesionario' | 'admin';
  city?: string;
}

const AUTH_STORAGE_KEY = 'autoselect_auth_user';

function getStoredUser(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function setStoredUser(user: AuthUser | null): void {
  if (user) {
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

function buildAuthHeaders(user: AuthUser | null): Record<string, string> {
  if (!user) return {};
  return {
    'x-user-role': user.role,
    'x-user-id': String(user.id),
  };
}

function syncAuthUi(user: AuthUser | null): void {
  const labelEl = document.getElementById('auth-user-label');
  const badgeEl = document.getElementById('auth-role-badge');
  const logoutBtn = document.getElementById('logout-btn') as HTMLButtonElement | null;
  const openBtn = document.getElementById('open-auth-modal-btn') as HTMLButtonElement | null;
  const hintEl = document.getElementById('crud-permission-hint');
  const createBtn = document.getElementById('vehicle-create-btn') as HTMLButtonElement | null;

  if (labelEl) {
    labelEl.textContent = user ? `${user.fullName} (${user.email})` : 'Invitado (sin autenticar)';
  }
  if (badgeEl) {
    badgeEl.textContent = user ? user.role : 'guest';
  }
  if (logoutBtn) {
    logoutBtn.hidden = !user;
  }
  if (openBtn) {
    openBtn.textContent = user ? 'Cambiar cuenta' : 'Iniciar sesión / Registrarse';
  }

  const canCreate = user && ['vendedor', 'concesionario', 'admin'].includes(user.role);
  const canDelete = user && user.role === 'admin';

  if (createBtn) {
    createBtn.disabled = !canCreate;
  }
  if (hintEl) {
    if (!user) {
      hintEl.textContent = 'Inicia sesión con vendedor, concesionario o admin para crear; admin para eliminar.';
    } else if (canDelete) {
      hintEl.textContent = 'Rol admin activo: puedes crear y eliminar vehículos.';
    } else if (canCreate) {
      hintEl.textContent = `Rol ${user.role} activo: puedes crear vehículos (eliminar requiere admin).`;
    } else {
      hintEl.textContent = 'Rol comprador activo: solo lectura (sin permisos de alta/baja).';
    }
  }

  // Muestra u oculta botones de eliminar en tarjetas ya renderizadas
  document.querySelectorAll<HTMLButtonElement>('[data-delete-vehicle-id]').forEach((btn) => {
    btn.hidden = !canDelete;
  });
}

function attachDeleteButtons(user: AuthUser | null): void {
  const listEl = document.getElementById('vehicle-list');
  const feedbackEl = document.getElementById('vehicle-crud-feedback');
  const refreshReportBtn = document.getElementById('refresh-seller-report') as HTMLButtonElement | null;
  const canDelete = Boolean(user && user.role === 'admin');

  if (!listEl) return;

  listEl.querySelectorAll<HTMLLIElement>('li.task-item').forEach((li) => {
    if (li.querySelector('[data-delete-vehicle-id]')) return;
// Lee el ID directamente del atributo data-vehicle-id asignado por vehicle.view.ts para evitar parsear texto.
    const vehicleId = li.dataset.vehicleId?.trim();
    if (!vehicleId) return;

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger btn-sm';
    // Asocia el botón de eliminar al ID leído desde data-vehicle-id.
    delBtn.dataset.deleteVehicleId = vehicleId;
    delBtn.textContent = 'Eliminar';
    delBtn.hidden = !canDelete;

    delBtn.addEventListener('click', async () => {
      const currentUser = getStoredUser();
      if (feedbackEl) feedbackEl.textContent = 'Eliminando vehículo...';

 // Envía el DELETE contra el endpoint REST usando el ID limpio del vehículo.
      const res = await fetch(`/api/vehicles/${vehicleId}`, {
        method: 'DELETE',
        headers: {
          ...buildAuthHeaders(currentUser),
        },
      });

      if (res.ok || res.status === 204) {
        li.remove();
  // Informa en pantalla que el vehículo fue eliminado sin depender de variables viejas.
        if (feedbackEl) feedbackEl.textContent = `Vehículo #${vehicleId} eliminado.`;
        refreshReportBtn?.click();
  // Dispara el refresco en caliente para sincronizar el catálogo y la caché con Neon tras borrar.
        window.dispatchEvent(new CustomEvent('autoselect:vehicles-changed'));
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (feedbackEl) {
        feedbackEl.textContent = `Error ${res.status}: ${data.error ?? 'No se pudo eliminar'}`;
      }
    });

    li.appendChild(delBtn);
  });
}

function setupAuthModal(): void {
  const modal = document.getElementById('auth-modal');
  const openBtn = document.getElementById('open-auth-modal-btn');
  const closeBtn = document.getElementById('close-auth-modal-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const tabLogin = document.getElementById('tab-login-btn');
  const tabRegister = document.getElementById('tab-register-btn');
  const loginForm = document.getElementById('login-form') as HTMLFormElement | null;
  const registerForm = document.getElementById('register-form') as HTMLFormElement | null;
  const feedbackEl = document.getElementById('auth-feedback');

  const setTab = (mode: 'login' | 'register') => {
    if (!loginForm || !registerForm) return;
    const isLogin = mode === 'login';
    loginForm.hidden = !isLogin;
    registerForm.hidden = isLogin;
    tabLogin?.classList.toggle('btn-primary', isLogin);
    tabLogin?.classList.toggle('btn-outline', !isLogin);
    tabRegister?.classList.toggle('btn-primary', !isLogin);
    tabRegister?.classList.toggle('btn-outline', isLogin);
    if (feedbackEl) feedbackEl.textContent = '';
  };

  openBtn?.addEventListener('click', () => {
    setTab('login');
    modal?.classList.add('open');
  });

  closeBtn?.addEventListener('click', () => modal?.classList.remove('open'));
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('open');
  });

  tabLogin?.addEventListener('click', () => setTab('login'));
  tabRegister?.addEventListener('click', () => setTab('register'));

  logoutBtn?.addEventListener('click', () => {
    setStoredUser(null);
    syncAuthUi(null);
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = (document.getElementById('login-email') as HTMLInputElement | null)?.value.trim() ?? '';
    const password = (document.getElementById('login-password') as HTMLInputElement | null)?.value ?? '';

    const res = await fetch('/api/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = (await res.json().catch(() => ({}))) as { user?: AuthUser; error?: string };
    if (!res.ok || !data.user) {
      if (feedbackEl) feedbackEl.textContent = data.error ?? 'Credenciales inválidas';
      return;
    }

    setStoredUser(data.user);
    syncAuthUi(data.user);
    attachDeleteButtons(data.user);
    modal?.classList.remove('open');
  });

  registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      fullName: (document.getElementById('reg-name') as HTMLInputElement | null)?.value.trim() ?? '',
      email: (document.getElementById('reg-email') as HTMLInputElement | null)?.value.trim() ?? '',
      phone: (document.getElementById('reg-phone') as HTMLInputElement | null)?.value.trim() ?? '',
      city: (document.getElementById('reg-city') as HTMLInputElement | null)?.value.trim() ?? 'Caracas',
      password: (document.getElementById('reg-password') as HTMLInputElement | null)?.value ?? '',
    };

    const res = await fetch('/api/users/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as { user?: AuthUser; error?: string };
    if (!res.ok || !data.user) {
      if (feedbackEl) feedbackEl.textContent = data.error ?? 'No se pudo registrar';
      return;
    }

    setStoredUser(data.user);
    syncAuthUi(data.user);
    attachDeleteButtons(data.user);
    modal?.classList.remove('open');
  });
}

function setupVehicleCrudAndFilters(): void {
  const createForm = document.getElementById('vehicle-create-form') as HTMLFormElement | null;
  const feedbackEl = document.getElementById('vehicle-crud-feedback');
  const searchInput = document.getElementById('vehicle-search') as HTMLInputElement | null;
  const headerSearchBtn = document.getElementById('header-search-btn');
  const refreshReportBtn = document.getElementById('refresh-seller-report') as HTMLButtonElement | null;

  document.querySelectorAll<HTMLButtonElement>('[data-quick-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      if (!searchInput) return;
      searchInput.value = chip.dataset.quickFilter ?? '';
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('vehicles-section')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  headerSearchBtn?.addEventListener('click', () => {
    searchInput?.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('vehicles-section')?.scrollIntoView({ behavior: 'smooth' });
  });

  createForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = getStoredUser();
    const payload = {
      brand: (document.getElementById('veh-brand') as HTMLInputElement | null)?.value.trim() ?? '',
      model: (document.getElementById('veh-model') as HTMLInputElement | null)?.value.trim() ?? '',
      year: Number((document.getElementById('veh-year') as HTMLInputElement | null)?.value ?? 0),
      priceUsd: Number((document.getElementById('veh-price') as HTMLInputElement | null)?.value ?? 0),
      mileageKm: Number((document.getElementById('veh-mileage') as HTMLInputElement | null)?.value ?? 0),
      city: (document.getElementById('veh-city') as HTMLInputElement | null)?.value.trim() ?? 'Caracas',
    };

    const res = await fetch('/api/vehicles', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(user),
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      if (feedbackEl) {
        feedbackEl.textContent = `Error ${res.status}: ${data.error ?? 'No se pudo crear el vehículo'}`;
      }
      return;
    }

    if (feedbackEl) {
      feedbackEl.textContent = 'Vehículo creado en Neon. Recarga o actualiza el reporte para verlo en el catálogo.';
    }
    createForm.reset();
    refreshReportBtn?.click();
  });
}

startTaskView();
startVehicleView();

const initialUser = getStoredUser();
setupAuthModal();
setupVehicleCrudAndFilters();
syncAuthUi(initialUser);

const vehicleList = document.getElementById('vehicle-list');
if (vehicleList) {
  const observer = new MutationObserver(() => attachDeleteButtons(getStoredUser()));
  observer.observe(vehicleList, { childList: true });
}
