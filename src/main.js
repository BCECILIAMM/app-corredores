import { createApp } from 'vue';
import PrimeVue from 'primevue/config';
import Aura from '@primeuix/themes/aura';
import 'primeicons/primeicons.css';
import App from './App.vue';
import './style.css';

createApp(App).use(PrimeVue, { theme: { preset: Aura, options: {
  darkModeSelector: '.modo-oscuro',
  cssLayer: { name: 'primevue', order: 'theme, base, primevue, components, utilities' },
} } }).mount('#app');
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
