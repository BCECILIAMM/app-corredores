# Entrena actiVida — app de corredores (PWA)

Aplicación web progresiva (se instala en el celular como una app) para **los corredores de actiVida**.
Usa el **mismo backend** que el Monitor (`../backend`, rutas `/api/app/...`) y la misma base de datos.
La coach publica rutinas, videos, cuestionarios, retos y evaluaciones ATP 360 desde el Monitor.
Cada invitación liga una cuenta a un perfil, vence a los siete días y se usa una vez.
No hay registro libre (decidido para que solo entre gente del club): en el acceso, «¿No tienes cuenta?»
explica cómo pedir la invitación. Se genera en el Monitor → App de corredores → Invitaciones.

> Estuvo archivada en `../../_archivo/app-movil-vieja/frontend` hasta el 5 dic 2026; ahora vive aquí.

## Qué tiene
- Inicio de sesión propio de cada corredor (`/api/app/activar` con la invitación y `/api/app/entrar`).
- **Hoy:** la rutina de su nivel (con videos) y marcar "Entrenamiento realizado".
- **Evaluación:** su evaluación ATP 360 (resultado, zonas, curva de lactato, prioridades, ritmos de pista,
  fuerza y técnica). Solo aparece cuando la coach toca «Mostrar en su app». `src/evaluacion.js` es una
  **copia** de lo necesario de `../administracion/src/components/evaluaciones/catalogos.js`: si allá cambian
  las zonas o las pruebas, cambia los dos.
- **Cuestionarios** y **Retos** (`app_retos`, cuentan entrenamientos realizados).
- **Modo reto** (`RetoMensual.vue`): el reto mensual que la coach activa en el Monitor aparece como invitación en «Hoy» y «Retos».
  Al tocarla el corredor ve qué se puede hacer (badges, niveles), se inscribe, registra actividades, ve su progreso y el ranking,
  y sale al menú principal con «Menú principal», «Salir» o el botón «atrás». Sin reto activo no se muestra nada.
  **Cada mes tiene su propio tema** (`src/temasMes.js`): temporada, clima y fiestas de México. Un tema son 7 colores + una escena
  ilustrada con alguien corriendo (`PortadaReto.vue`) + partículas (nieve, pétalos, lluvia, hojas, corazones, confeti) + una frase.
  El mes sale de la `fecha_inicio` del reto. Para ver cualquier mes: `?demo=1&mes=1…12`.
  Para cambiar un mes: edita su entrada en `TEMAS` (colores, emoji, frase); la escena es el bloque `escena === N` de `PortadaReto.vue`.
- Modo claro / oscuro y demostración con datos de ejemplo (`?demo=1`).

## Diseño
Pensada primero para el celular (iPhone y Android): Tailwind CSS v4 y animaciones con `tw-animate-css`
(ambos gratuitos, licencia MIT). Los componentes están en `src/style.css`. Tailwind v4 necesita
iOS 16.4 o Chrome 111 en adelante.

## Qué falta
- **Reto mensual:** fotos de evidencia y sincronizar con Strava/Garmin (la app del reto de septiembre, en
  `../../_archivo/reto-mensual-sep-2026/`, sigue de referencia).
- Publicarla en internet (HTTPS) para que los corredores la instalen.

## Desarrollo local

Con Node.js 22 o superior y el backend del Monitor escuchando en el puerto 3000:

```powershell
npm.cmd ci
npm.cmd run dev
```

El modo de desarrollo usa el puerto 5280. Para probar la instalación y la caché local:

```powershell
npm.cmd run build
npm.cmd run preview
```

Abre `http://localhost:5280/?demo=1` para revisar la experiencia con datos simulados. La dirección `http://localhost:5280/` abre el acceso real. Los datos personales y los videos requieren conexión. Para instalar en un teléfono, sirve la PWA y su API por HTTPS y configura la dirección de la PWA en el Monitor.

## API y despliegue

- En el backend del Monitor, `npm run db:app-corredores` prepara las tablas privadas. En instalaciones nuevas, `npm run db:init` también las prepara.
- El frontend puede usar un proxy de `/api` al backend o configurar `VITE_API_URL` al compilar. Si son orígenes distintos, agrega el dominio de la PWA a `CORS_ORIGIN` del backend.
- En el Monitor puedes declarar `VITE_APP_CORREDORES_URL` para rellenar la dirección de invitación automáticamente.
- La coach elige qué rutinas y cuestionarios publicar. Los retos cuentan entrenamientos realizados dentro de su periodo.
- Los enlaces de Google Drive necesitan permiso de lectura para los corredores. YouTube debe permitir reproducción insertada. Los enlaces directos MP4 o WebM deben servir el archivo por HTTPS.

## Cómo se relaciona con lo demás
```
1-plataforma/
├── backend/          ← una sola API para los dos frontends
├── administracion/   ← Monitor (Verito y la administradora)
└── app-corredores/   ← esta app (los corredores)
```
