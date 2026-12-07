/* Modelo (servicio): cliente HTTP de la API.
   La sesión viaja en una cookie HttpOnly que el navegador envía solo; aquí nunca se toca el token. */

const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, datos) {
    super((datos && datos.error) || `Error ${status}`);
    this.status = status;
    this.campos = (datos && datos.campos) || {};
    this.codigo = datos && datos.codigo;
    this.datos = datos || {};
  }
}

const oyentes = new Set();
/** Permite al AuthContext enterarse de un 401 o de "debe cambiar contraseña" en cualquier petición. */
export const alErrorDeSesion = (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); };

export async function pedir(metodo, ruta, cuerpo) {
  const opciones = {
    method: metodo,
    credentials: 'same-origin',
    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
  };
  if (cuerpo !== undefined) {
    opciones.headers['Content-Type'] = 'application/json';
    opciones.body = JSON.stringify(cuerpo);
  }
  let resp;
  try {
    resp = await fetch(BASE + ruta, opciones);
  } catch {
    throw new ApiError(0, { error: 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.' });
  }
  if (resp.status === 204) return null;
  let datos = null;
  try { datos = await resp.json(); } catch { /* respuesta sin JSON */ }
  if (!resp.ok) {
    const err = new ApiError(resp.status, datos);
    if (resp.status === 401 || err.codigo === 'DEBE_CAMBIAR_PASSWORD') oyentes.forEach((fn) => fn(err, ruta));
    throw err;
  }
  return datos;
}

export const api = {
  get: (r) => pedir('GET', r),
  post: (r, b = {}) => pedir('POST', r, b),
  put: (r, b = {}) => pedir('PUT', r, b),
  patch: (r, b = {}) => pedir('PATCH', r, b),
  delete: (r) => pedir('DELETE', r),
};

/** Arma ?a=1&b=2 omitiendo valores vacíos. */
export const query = (o) => {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => { if (v !== '' && v !== null && v !== undefined) p.set(k, v); });
  const s = p.toString();
  return s ? '?' + s : '';
};
