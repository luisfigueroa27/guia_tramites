/* Modelo (servicios): una función por endpoint de contracts/api.md. */
import { api, query } from './api';

export const guiaService = {
  obtener: () => api.get('/guia'),
};

export const authService = {
  login: (dni, password) => api.post('/auth/login', { dni, password }),
  logout: () => api.post('/auth/logout'),
  yo: () => api.get('/auth/yo'),
  cambiarPassword: (actual, nueva) => api.post('/auth/cambiar-password', { actual, nueva }),
  actualizarPerfil: (datos) => api.put('/perfil', datos),
};

export const registrosService = {
  listar: () => api.get('/registros'),
  agregar: (codigo) => api.post('/registros', { tramite: codigo }),
  importar: (codigos) => api.post('/registros/importar', { tramites: codigos }),
  ver: (id) => api.get(`/registros/${id}`),
  actualizar: (id, cambios) => api.patch(`/registros/${id}`, cambios),
  quitar: (id) => api.delete(`/registros/${id}`),
};

export const adminService = {
  resumen: () => api.get('/admin/resumen'),
  auditoria: (f) => api.get('/admin/auditoria' + query(f)),

  tramites: (f) => api.get('/admin/tramites' + query(f)),
  tramite: (id) => api.get(`/admin/tramites/${id}`),
  crearTramite: (d) => api.post('/admin/tramites', d),
  actualizarTramite: (id, d) => api.put(`/admin/tramites/${id}`, d),
  eliminarTramite: (id) => api.delete(`/admin/tramites/${id}`),
  actualizarUit: (uit) => api.put('/admin/configuracion/uit', { uit }),

  usuarios: (f) => api.get('/admin/usuarios' + query(f)),
  usuario: (id) => api.get(`/admin/usuarios/${id}`),
  crearUsuario: (d) => api.post('/admin/usuarios', d),
  actualizarUsuario: (id, d) => api.put(`/admin/usuarios/${id}`, d),
  restablecerPassword: (id, password) => api.post(`/admin/usuarios/${id}/restablecer-password`, { password }),

  registros: (f) => api.get('/admin/registros' + query(f)),
  registro: (id) => api.get(`/admin/registros/${id}`),
  actualizarRegistro: (id, d) => api.patch(`/admin/registros/${id}`, d),
};
