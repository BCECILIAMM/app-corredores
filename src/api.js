const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export async function pedir(ruta, { token, metodo = 'GET', datos } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${base}/api/app${ruta}`, {
      method: metodo,
      cache: 'no-store',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(datos ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(datos ? { body: JSON.stringify(datos) } : {}),
    });
  } catch {
    throw new Error('Revisa tu conexión y vuelve a intentarlo.');
  }
  if (!respuesta.ok) {
    const detalle = respuesta.status < 500 ? await respuesta.json().catch(() => ({})) : {};
    const error = new Error(detalle.error || 'El Monitor no está disponible en este momento.');
    error.status = respuesta.status;
    throw error;
  }
  return respuesta.status === 204 ? null : respuesta.json();
}
