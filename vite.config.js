import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

const proxy = { '/api': { target: 'http://127.0.0.1:3000', changeOrigin: true } };

// La caché guarda solo los archivos públicos del diseño. Las respuestas de la API
// y los videos nunca entran en ella, ni siquiera durante el uso sin conexión.
const trabajador = {
  name: 'entrena-service-worker',
  // Desarrollo y vista previa comparten el puerto 5280. Un trabajador que quedó
  // instalado de la versión compilada deja la página en blanco en desarrollo, así
  // que aquí /sw.js entrega uno que borra su caché, se quita y recarga la página.
  configureServer(servidor) {
    servidor.middlewares.use('/sw.js', (peticion, respuesta) => {
      respuesta.setHeader('Content-Type', 'text/javascript');
      respuesta.setHeader('Cache-Control', 'no-store');
      respuesta.end(`
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil((async () => {
  const claves = await caches.keys();
  await Promise.all(claves.filter((clave) => clave.startsWith('entrena-activida-')).map((clave) => caches.delete(clave)));
  await self.registration.unregister();
  const ventanas = await self.clients.matchAll({ type: 'window' });
  await Promise.all(ventanas.map((ventana) => ventana.navigate(ventana.url)));
})()));
`);
    });
  },
  generateBundle(opciones, archivos) {
    const recursos = [
      '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png',
      '/logo.png', '/portada.jpg', ...Object.keys(archivos).map((ruta) => `/${ruta}`),
    ];
    const codigo = readFileSync(new URL('./service-worker.js', import.meta.url), 'utf8');
    const version = createHash('sha256').update(JSON.stringify(recursos) + codigo).digest('hex').slice(0, 12);
    this.emitFile({
      type: 'asset',
      fileName: 'sw.js',
      source: codigo.replace('__CACHE_VERSION__', version).replace('__PRECACHE__', JSON.stringify(recursos)),
    });
  },
};

export default defineConfig({
  plugins: [vue(), tailwindcss(), trabajador],
  server: { host: '0.0.0.0', port: 5280, strictPort: true, proxy },
  preview: { host: '0.0.0.0', port: 5280, strictPort: true, proxy },
});
