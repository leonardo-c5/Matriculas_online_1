
export async function authFetch(url, opciones = {}) {
  const token = sessionStorage.getItem('authToken');

  if (!token) {
    throw new Error('No existe una sesión activa.');
  }

  const headers = new Headers(opciones.headers || {});
  headers.set('Authorization', `Bearer ${token}`);

  const respuesta = await fetch(url, {
    ...opciones,
    headers,
    cache: 'no-store'
  });

  if (respuesta.status === 401) {
    throw new Error('Sesión inválida o expirada.');
  }

  if (respuesta.status === 403) {
    throw new Error('No tienes permisos para esta operación.');
  }

  if (!respuesta.ok) {
    throw new Error(`Error HTTP ${respuesta.status}`);
  }

  return respuesta;
}
