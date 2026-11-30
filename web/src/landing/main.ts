/**
 * web/src/landing-main.ts — titik masuk landing page penjualan (/).
 * Dipanggil oleh: web/index.html.
 * Memanggil: Vue, landing/LandingApp.vue, directive v-reveal, font self-host, main.css.
 */
import { createApp } from 'vue';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import '@fontsource/great-vibes/400.css';
import '@fontsource/amiri/400.css';
import '@fontsource/cormorant-garamond/600.css';
import '../styles/main.css';
import LandingApp from './LandingApp.vue';
import { vReveal } from '../lib/reveal.ts';

createApp(LandingApp).directive('reveal', vReveal).mount('#landing');
