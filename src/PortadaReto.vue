<script setup>
// Ilustración del encabezado del modo reto (reemplaza la foto del corredor del menú principal).
// Cada mes tiene su escena (temporada, clima o fiesta: ver temasMes.js) y siempre aparece alguien corriendo hacia la meta.
import { computed } from 'vue';

const props = defineProps({ tema: { type: Object, required: true } });
const escena = computed(() => props.tema.escena);

// Posiciones fijas de las partículas: así no cambian entre una pantalla y otra
const particulas = computed(() => {
  const p = props.tema.particulas;
  if (!p) return [];
  return Array.from({ length: p.cantidad }, (_, i) => ({
    x: (i * 47 + 9) % 100, tam: 3 + (i * 5) % 5, dur: (p.tipo === 'lluvia' ? 0.9 : 7) + ((i * 3) % 6) * (p.tipo === 'lluvia' ? 0.12 : 1),
    ret: -((i * 1.7) % 8), tono: i % 3,
  }));
});

const estrellas = [[40, 28, 1.6], [92, 52, 1.2], [150, 22, 1.4], [205, 60, 1], [255, 30, 1.5], [372, 24, 1.2], [118, 84, 1], [300, 88, 1.1]];
const conEstrellas = computed(() => [1, 9, 10, 11, 12].includes(escena.value));

// Fuegos artificiales de enero: rayos que salen de un punto
const chispas = Array.from({ length: 12 }, (_, k) => {
  const a = (k * 30 * Math.PI) / 180;
  return { x1: Math.cos(a) * 7, y1: Math.sin(a) * 7, x2: Math.cos(a) * 23, y2: Math.sin(a) * 23 };
});
const fuegos = [{ x: 330, y: 62, r: 0, c: 'fw-a' }, { x: 252, y: 36, r: 1.3, c: 'fw-b' }, { x: 372, y: 118, r: 2.4, c: 'fw-c' }];

// Papel picado: banderines colgando de un cordón (septiembre y Día de Muertos)
const colgantes = computed(() => {
  const colores = escena.value === 9 ? ['#1fa05a', '#f7f3e6', '#e03a4a'] : ['#ff7b2e', '#d6338f', '#ffb703', '#8b5cf6'];
  return Array.from({ length: 9 }, (_, i) => {
    const t = (i + 0.5) / 9;
    const x = (1 - t) ** 2 * 96 + 2 * (1 - t) * t * 250 + t ** 2 * 410;
    const y = (1 - t) ** 2 * 8 + 2 * (1 - t) * t * 52 + t ** 2 * 16;
    return { x, y, color: colores[i % colores.length] };
  });
});

const rayosSol = Array.from({ length: 14 }, (_, k) => k * (360 / 14));
const arcoiris = ['#ff5252', '#ff9a3c', '#ffe14d', '#4cd37b', '#4aa8ff', '#6a6cf0', '#a55cf0'];
const floresPrimavera = [[196, 226, 0], [214, 222, 1], [236, 214, 2], [250, 232, 0], [290, 226, 1], [306, 222, 0], [352, 214, 2], [366, 224, 1], [388, 226, 0], [176, 234, 2], [270, 236, 1], [330, 232, 2]];
const cempasuchil = [[176, 236], [190, 230], [204, 238], [222, 232], [240, 238], [284, 232], [320, 238], [336, 228], [350, 236], [394, 230], [160, 240], [300, 240]];
</script>

<template>
  <div class="portada-escena" aria-hidden="true">
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMaxYMax slice">
      <defs>
        <radialGradient id="luna-brillo"><stop offset="0" stop-color="#fff3c4" stop-opacity="0.55" /><stop offset="1" stop-color="#fff3c4" stop-opacity="0" /></radialGradient>
        <radialGradient id="sol-brillo"><stop offset="0" stop-color="#fff0a8" stop-opacity="0.7" /><stop offset="1" stop-color="#fff0a8" stop-opacity="0" /></radialGradient>
        <linearGradient id="mar-fondo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f6f8a" /><stop offset="1" stop-color="#083c52" /></linearGradient>
      </defs>
      <g v-if="conEstrellas"><circle v-for="(e, i) in estrellas" :key="i" :cx="e[0]" :cy="e[1]" :r="e[2]" fill="#fff" opacity="0.75" /></g>

      <!-- ───── 1 · Enero: fuegos artificiales sobre colinas con nieve ───── -->
      <g v-if="escena === 1">
        <g v-for="(f, i) in fuegos" :key="i" :transform="`translate(${f.x} ${f.y})`">
          <g class="estallido" :class="f.c" :style="{ animationDelay: `${f.r}s` }">
            <line v-for="(c, k) in chispas" :key="k" :x1="c.x1" :y1="c.y1" :x2="c.x2" :y2="c.y2" stroke-width="2.4" stroke-linecap="round" />
            <circle v-for="(c, k) in chispas" :key="`p${k}`" :cx="c.x2 * 1.25" :cy="c.y2 * 1.25" r="1.6" />
          </g>
        </g>
        <g transform="translate(0 -34)">
        <polygon points="110,290 215,128 262,176 318,116 400,180 400,290" fill="#1d6a88" />
        <polygon points="198,148 215,128 234,154 224,150 212,158" fill="#eafaff" opacity="0.92" />
        <polygon points="300,138 318,116 338,142 326,138 314,145" fill="#eafaff" opacity="0.92" />
        <polygon points="160,290 262,162 318,208 368,152 400,176 400,290" fill="#e1f5fb" />
        <polygon points="205,290 262,200 318,222 368,196 400,210 400,290" fill="#bfe7f2" opacity="0.9" />
        </g>
      </g>

      <!-- ───── 2 · Febrero: un corazón como sol del atardecer ───── -->
      <g v-else-if="escena === 2">
        <circle cx="346" cy="98" r="62" fill="url(#luna-brillo)" opacity="0.7" />
        <path d="M0 14 C -28 -6 -14 -28 0 -12 C 14 -28 28 -6 0 14Z" transform="translate(346 98) scale(1.5)" fill="#ffd1de" />
        <path d="M0 14 C -28 -6 -14 -28 0 -12 C 14 -28 28 -6 0 14Z" transform="translate(262 52) scale(0.6)" fill="none" stroke="#ffd1de" stroke-width="3" opacity="0.6" />
        <path d="M0 14 C -28 -6 -14 -28 0 -12 C 14 -28 28 -6 0 14Z" transform="translate(384 40) scale(0.45)" fill="#ffd1de" opacity="0.5" />
        <ellipse cx="270" cy="96" rx="36" ry="8" fill="#ffc2d4" opacity="0.22" /><ellipse cx="226" cy="108" rx="28" ry="6" fill="#ffc2d4" opacity="0.18" />
        <g transform="translate(0 -34)">
        <polygon points="110,290 215,152 290,196 360,138 400,164 400,290" fill="#8a1042" />
        <polygon points="160,290 262,178 330,214 380,182 400,190 400,290" fill="#5f0b2e" />
        </g>
      </g>

      <!-- ───── 3 · Marzo: primavera, flores y un árbol en flor ───── -->
      <g v-else-if="escena === 3">
        <circle cx="342" cy="66" r="58" fill="url(#sol-brillo)" />
        <circle cx="342" cy="66" r="20" fill="#fff3a0" />
        <g class="nube-va"><ellipse cx="238" cy="62" rx="34" ry="9" fill="#fff" opacity="0.4" /><ellipse cx="260" cy="54" rx="22" ry="8" fill="#fff" opacity="0.4" /></g>
        <ellipse cx="380" cy="118" rx="26" ry="6" fill="#fff" opacity="0.3" />
        <g transform="translate(0 -34)">
        <polygon points="110,290 220,162 300,202 370,152 400,170 400,290" fill="#3f8f3a" />
        <polygon points="150,290 255,180 330,214 390,184 400,188 400,290" fill="#2c6e2d" />
        <rect x="370" y="168" width="4.5" height="26" fill="#5a3a22" />
        <circle cx="372" cy="162" r="15" fill="#ffb7d5" /><circle cx="360" cy="170" r="10" fill="#ff9fc6" /><circle cx="385" cy="170" r="10" fill="#ffc7de" />
        <circle v-for="(f, i) in floresPrimavera" :key="i" :cx="f[0]" :cy="f[1]" r="2.6" :fill="['#ffd93d', '#f9a8d4', '#ffffff'][f[2]]" />
        </g>
      </g>

      <!-- ───── 4 · Abril: lluvia, arcoíris y papalote ───── -->
      <g v-else-if="escena === 4">
        <g fill="#5d6e91" opacity="0.85"><ellipse cx="318" cy="36" rx="46" ry="14" /><ellipse cx="362" cy="48" rx="40" ry="13" /><ellipse cx="270" cy="50" rx="34" ry="11" /></g>
        <g transform="translate(246 84)"><g class="papalote">
          <polygon points="0,-17 11,0 0,17 -11,0" fill="#ffe066" /><polygon points="0,-17 11,0 0,0" fill="#ffb347" /><polygon points="-11,0 0,17 0,0" fill="#ff8a65" />
          <path d="M0 17 Q -9 30 2 40 Q 11 50 0 62" fill="none" stroke="#7dd3fc" stroke-width="2" /><circle cx="-4" cy="31" r="2.4" fill="#7dd3fc" /><circle cx="3" cy="45" r="2.4" fill="#7dd3fc" />
        </g></g>
        <g transform="translate(0 -34)">
        <path v-for="(c, i) in arcoiris" :key="c" :d="`M${350 - (82 - i * 6)} 208 A ${82 - i * 6} ${82 - i * 6} 0 0 1 ${350 + (82 - i * 6)} 208`" fill="none" :stroke="c" stroke-width="6" opacity="0.85" />
        <polygon points="110,290 210,172 290,208 350,172 400,188 400,290" fill="#2b4f7a" />
        <polygon points="170,290 262,192 330,220 400,198 400,290" fill="#1b3a5e" />
        </g>
      </g>

      <!-- ───── 5 · Mayo: sol grande de calor y nopal ───── -->
      <g v-else-if="escena === 5">
        <g transform="translate(0 -34)">
        <circle cx="330" cy="168" r="92" fill="url(#sol-brillo)" />
        <g transform="translate(330 168)"><g class="giro"><polygon v-for="r in rayosSol" :key="r" points="-5,-46 5,-46 0,-68" fill="#ffe9a6" opacity="0.5" :transform="`rotate(${r})`" /></g></g>
        <circle cx="330" cy="168" r="34" fill="#fff2b8" />
        <polygon points="110,290 220,178 300,208 380,168 400,176 400,290" fill="#9c2d0c" />
        <polygon points="150,290 255,202 330,224 400,206 400,290" fill="#6b1c08" />
        </g>
      </g>

      <!-- ───── 6 · Junio: verano, sol alto, nubes y árboles ───── -->
      <g v-else-if="escena === 6">
        <circle cx="330" cy="58" r="64" fill="url(#sol-brillo)" />
        <g transform="translate(330 58)"><g class="giro"><line v-for="r in rayosSol" :key="r" x1="0" y1="-30" x2="0" y2="-40" stroke="#ffe97a" stroke-width="3" stroke-linecap="round" :transform="`rotate(${r})`" /></g></g>
        <circle cx="330" cy="58" r="22" fill="#fff1a0" />
        <g class="nube-va"><ellipse cx="284" cy="96" rx="30" ry="9" fill="#fff" opacity="0.6" /><ellipse cx="304" cy="88" rx="20" ry="9" fill="#fff" opacity="0.6" /></g>
        <g class="nube-va lenta"><ellipse cx="376" cy="118" rx="22" ry="7" fill="#fff" opacity="0.5" /><ellipse cx="364" cy="113" rx="14" ry="6" fill="#fff" opacity="0.5" /></g>
        <path d="M210 40 q4 -5 8 0 q4 -5 8 0 M268 28 q3 -4 6 0 q3 -4 6 0" fill="none" stroke="#fff" stroke-width="1.6" opacity="0.8" />
        <g transform="translate(0 -34)">
        <polygon points="110,290 200,180 290,204 360,164 400,178 400,290" fill="#0f8a6c" />
        <rect x="231" y="184" width="3" height="10" fill="#053a2e" /><circle cx="232.5" cy="180" r="11" fill="#0a5f48" />
        <rect x="346" y="168" width="3" height="10" fill="#053a2e" /><circle cx="347.5" cy="163" r="12" fill="#0a5f48" />
        <rect x="372" y="160" width="3.5" height="12" fill="#053a2e" /><circle cx="374" cy="153" r="15" fill="#0b6a50" />
        <polygon points="150,290 250,198 330,220 400,200 400,290" fill="#07604d" />
        </g>
      </g>

      <!-- ───── 7 · Julio: playa al atardecer ───── -->
      <g v-else-if="escena === 7">
        <g transform="translate(0 -34)">
        <circle cx="318" cy="176" r="70" fill="url(#sol-brillo)" />
        <circle cx="318" cy="176" r="34" fill="#ffd27a" />
        <rect x="0" y="176" width="400" height="120" fill="url(#mar-fondo)" />
        <g stroke="#ffd27a" stroke-width="2.4" stroke-linecap="round" opacity="0.6"><line x1="300" y1="184" x2="336" y2="184" /><line x1="306" y1="192" x2="330" y2="192" /><line x1="310" y1="200" x2="326" y2="200" /></g>
        <g class="ola"><path d="M120 190 q10 -5 20 0 t20 0 t20 0 t20 0 M230 206 q10 -5 20 0 t20 0 t20 0" fill="none" stroke="#fff" stroke-width="1.8" opacity="0.4" /></g>
        <g class="ola lenta"><path d="M160 214 q10 -5 20 0 t20 0 t20 0 M320 192 q10 -5 20 0 t20 0 t20 0" fill="none" stroke="#fff" stroke-width="1.8" opacity="0.3" /></g>
        <polygon points="150,290 215,214 290,200 360,192 400,188 400,290" fill="#f1c27d" />
        <path d="M150 240 L215 222 L290 210 L400 198" fill="none" stroke="#d9a35f" stroke-width="2" opacity="0.7" />
        </g>
      </g>

      <!-- ───── 8 · Agosto: tormenta de verano ───── -->
      <g v-else-if="escena === 8">
        <g fill="#1b2a33"><ellipse cx="300" cy="40" rx="62" ry="22" /><ellipse cx="352" cy="54" rx="68" ry="24" /><ellipse cx="392" cy="34" rx="40" ry="20" /></g>
        <g fill="#263a46"><ellipse cx="262" cy="58" rx="46" ry="17" /><ellipse cx="322" cy="64" rx="50" ry="17" /></g>
        <polygon class="rayo" points="330,70 316,100 327,100 318,128 346,92 334,92 342,70" fill="#ffe45e" />
        <g transform="translate(0 -34)">
        <polygon points="110,290 205,176 290,206 360,168 400,182 400,290" fill="#17352f" />
        <polygon points="160,290 255,198 330,222 400,202 400,290" fill="#0f2622" />
        <ellipse cx="300" cy="228" rx="16" ry="2.6" fill="#7fb7c9" opacity="0.4" /><ellipse cx="362" cy="234" rx="20" ry="3" fill="#7fb7c9" opacity="0.4" />
        </g>
      </g>

      <!-- ───── 9 · Septiembre: papel picado y campana ───── -->
      <g v-else-if="escena === 9">
        <g transform="translate(0 -34)">
        <polygon points="110,290 215,164 290,202 360,148 400,172 400,290" fill="#0c5a35" />
        <polygon points="160,290 262,184 330,216 380,188 400,194 400,290" fill="#073d24" />
        <g transform="translate(352 112)">
          <circle r="34" fill="url(#luna-brillo)" />
          <path d="M-15 16 Q-15 -6 0 -13 Q15 -6 15 16 Z" fill="#f2c14e" /><rect x="-18" y="14" width="36" height="4" rx="2" fill="#e0a82e" /><circle cy="21" r="3.4" fill="#e0a82e" /><circle cy="-15" r="3" fill="#e0a82e" />
        </g>
        </g>
      </g>

      <!-- ───── 10 · Octubre: otoño, luna de Halloween y murciélagos ───── -->
      <g v-else-if="escena === 10">
        <circle cx="336" cy="96" r="64" fill="url(#luna-brillo)" />
        <circle cx="336" cy="96" r="32" fill="#ffb347" /><circle cx="326" cy="88" r="5" fill="#f59a2c" /><circle cx="346" cy="104" r="7" fill="#f59a2c" opacity="0.8" />
        <g fill="#120a05">
          <g transform="translate(250 54)"><g class="vuelo"><path d="M0 0 Q-6 -7 -14 -1 Q-8 -2 -4 3 Q0 -1 4 3 Q8 -2 14 -1 Q6 -7 0 0Z" /></g></g>
          <g transform="translate(296 30) scale(0.8)"><g class="vuelo lenta"><path d="M0 0 Q-6 -7 -14 -1 Q-8 -2 -4 3 Q0 -1 4 3 Q8 -2 14 -1 Q6 -7 0 0Z" /></g></g>
          <g transform="translate(378 62) scale(0.7)"><g class="vuelo"><path d="M0 0 Q-6 -7 -14 -1 Q-8 -2 -4 3 Q0 -1 4 3 Q8 -2 14 -1 Q6 -7 0 0Z" /></g></g>
        </g>
        <g transform="translate(0 -34)">
        <polygon points="110,290 215,160 290,200 360,150 400,172 400,290" fill="#4d230a" />
        <polygon points="160,290 262,186 330,218 380,190 400,196 400,290" fill="#2d1407" />
        </g>
      </g>

      <!-- ───── 11 · Noviembre: Día de Muertos ───── -->
      <g v-else-if="escena === 11">
        <circle cx="346" cy="108" r="40" fill="url(#luna-brillo)" />
        <circle cx="346" cy="108" r="15" fill="#fff3d6" />
        <g transform="translate(0 -34)">
        <polygon points="110,290 215,166 290,204 360,152 400,174 400,290" fill="#5a1245" />
        <polygon points="160,290 262,188 330,218 380,192 400,198 400,290" fill="#3a0a30" />
        <g v-for="(f, i) in cempasuchil" :key="i"><circle :cx="f[0]" :cy="f[1]" r="4.2" :fill="i % 2 ? '#ff9a1f' : '#ffb703'" /><circle :cx="f[0]" :cy="f[1]" r="1.6" fill="#c2570c" /></g>
        </g>
      </g>

      <!-- ───── 12 · Diciembre: noche de nieve con luna, montañas y pinos ───── -->
      <g v-else>
        <g transform="translate(0 -34)">
        <circle cx="356" cy="122" r="58" fill="url(#luna-brillo)" />
        <circle cx="356" cy="122" r="18" fill="#fff3c4" />
        <polygon points="110,290 215,112 262,170 318,100 400,176 400,290" fill="#3a2a86" />
        <polygon points="195,134 215,112 236,142 224,138 212,146" fill="#f3efff" opacity="0.9" />
        <polygon points="300,124 318,100 338,128 326,124 314,131" fill="#f3efff" opacity="0.9" />
        <polygon points="160,290 262,150 318,205 368,142 400,170 400,290" fill="#24185f" />
        </g>
      </g>

      <!-- Camino, meta y quien corre hacia ella (iguales todos los meses; cambian los colores) -->
      <g transform="translate(0 -34)">
      <path class="ruta" d="M205 240 C 235 214, 300 214, 330 190" fill="none" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round" opacity="0.85" />
      <g class="meta" transform="translate(330 150)"><rect x="-1.5" y="0" width="3" height="40" fill="#f3efff" /><path class="bandera" d="M1.5 1 L24 6 L1.5 14 Z" /></g>
      <g transform="translate(266 214) scale(1.15)"><g class="trote corredor" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="3" cy="-24" r="3.8" fill="#fff" stroke="none" />
        <path d="M2 -19 L-2 -7 M1 -16 L8 -12 L11 -17 M1 -16 L-6 -13 L-9 -8 M-2 -7 L6 -3 L5 5 M-2 -7 L-8 -1 L-14 -5" />
      </g></g>

      <!-- Lo que queda delante del camino -->
      <g v-if="escena === 1" fill="#0b3a4d"><polygon points="352,240 366,196 380,240" /><polygon points="376,240 389,200 400,240" /><polygon points="334,240 345,208 356,240" />
        <polygon points="360,206 366,196 372,206" fill="#eafaff" /><polygon points="383,210 389,200 395,210" fill="#eafaff" /></g>
      <g v-else-if="escena === 5" fill="#2a0d05" stroke="#2a0d05"><g transform="translate(372 208)"><rect x="-5" y="-36" width="10" height="40" rx="5" stroke="none" /><path d="M-5 -14 H-15 V-27 M5 -22 H15 V-32" fill="none" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" /></g></g>
      <g v-else-if="escena === 7"><g transform="translate(380 200)" fill="none" stroke-linecap="round">
        <path d="M0 0 Q-7 -30 6 -60" stroke="#2a1408" stroke-width="5" />
        <path d="M6 -60 Q-14 -74 -32 -54 M6 -60 Q-6 -82 -22 -76 M6 -60 Q14 -84 32 -74 M6 -60 Q28 -66 36 -48 M6 -60 Q-2 -70 -12 -56" stroke="#052d2a" stroke-width="4.5" /></g></g>
      <g v-else-if="escena === 10"><g fill="#ff8c1a" transform="translate(304 214)">
        <ellipse rx="11" ry="9" /><ellipse rx="6" ry="9" fill="#f07400" /><rect x="-1.5" y="-13" width="3" height="5" rx="1" fill="#3b2a10" />
        <polygon points="-6,-2 -3,-5 0,-2" fill="#2b1400" /><polygon points="1,-2 4,-5 7,-2" fill="#2b1400" /><path d="M-5 3 L-2 5 L0 3 L2 5 L5 3" fill="none" stroke="#2b1400" stroke-width="1.6" /></g>
        <g transform="translate(378 206)" fill="none" stroke="#0c0603" stroke-linecap="round"><path d="M0 0 Q-2 -28 2 -50" stroke-width="5" /><path d="M1 -24 Q-12 -30 -18 -44 M1 -34 Q12 -38 16 -52 M2 -50 Q-6 -60 -10 -68 M2 -50 Q8 -58 14 -62" stroke-width="2.6" /></g></g>
      <g v-else-if="escena === 11">
        <g transform="translate(372 212)"><ellipse cx="0" cy="-16" rx="13" ry="12" fill="#fff7e8" /><rect x="-8" y="-8" width="16" height="9" rx="3" fill="#fff7e8" />
          <circle cx="-5" cy="-17" r="3.8" fill="#2a0620" /><circle cx="5" cy="-17" r="3.8" fill="#2a0620" /><circle cx="-5" cy="-17" r="5.2" fill="none" stroke="#ff7b2e" stroke-width="1.5" /><circle cx="5" cy="-17" r="5.2" fill="none" stroke="#d6338f" stroke-width="1.5" />
          <polygon points="0,-12 -2,-8 2,-8" fill="#2a0620" /><path d="M-4 -7 V0 M0 -7 V0 M4 -7 V0" stroke="#2a0620" stroke-width="1" /><circle cx="0" cy="-25" r="2" fill="#ffb703" /></g>
        <g transform="translate(292 216)"><rect x="-2.5" y="-12" width="5" height="14" fill="#fff3d6" /><g class="llama"><ellipse cx="0" cy="-16.5" rx="2.4" ry="4" fill="#ffb703" /></g></g>
        <g transform="translate(304 220)"><rect x="-2.5" y="-9" width="5" height="11" fill="#fff3d6" /><g class="llama"><ellipse cx="0" cy="-13" rx="2.2" ry="3.6" fill="#ff9a1f" /></g></g>
      </g>
      <g v-else-if="escena === 12" fill="#120c3a"><polygon points="352,240 366,196 380,240" /><polygon points="362,218 374,176 386,218" /><polygon points="376,240 389,200 400,240" /><polygon points="334,240 345,208 356,240" /></g>

      </g>

      <!-- Cordón de papel picado -->
      <g v-if="escena === 9 || escena === 11">
        <path d="M96 8 Q 250 52 410 16" fill="none" stroke="#fff" stroke-width="1.4" opacity="0.7" />
        <g v-for="(b, i) in colgantes" :key="i" :transform="`translate(${b.x} ${b.y})`">
          <polygon points="-10,0 10,0 10,17 5,14 0,17 -5,14 -10,17" :fill="b.color" />
          <circle cx="0" cy="6" r="2.2" fill="#fff" opacity="0.4" /><circle cx="-5" cy="11" r="1.2" fill="#fff" opacity="0.4" /><circle cx="5" cy="11" r="1.2" fill="#fff" opacity="0.4" />
        </g>
      </g>
      <rect v-if="escena === 8" class="destello" x="0" y="0" width="400" height="240" fill="#fff" />
    </svg>
    <template v-if="tema.particulas">
      <span
        v-for="(c, i) in particulas" :key="i" class="part" :class="`p-${tema.particulas.tipo}`"
        :style="{ left: `${c.x}%`, '--t': `${c.tam}px`, '--pc': tema.particulas.color, '--tono': c.tono, animationDuration: `${c.dur}s`, animationDelay: `${c.ret}s` }"
      />
    </template>
  </div>
</template>
