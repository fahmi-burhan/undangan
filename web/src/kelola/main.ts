/**
 * web/src/kelola/main.ts — titik masuk halaman kelola klien (/<slug>/admin).
 * Dipanggil oleh: web/kelola.html.
 * Memanggil: Vue, kelola/ClientApp.vue, font Lato & Playfair, main.css.
 */
import { createApp } from 'vue';
import '@fontsource/playfair-display/700.css';
import '@fontsource/lato/400.css';
import '@fontsource/lato/700.css';
import '../styles/main.css';
import ClientApp from './ClientApp.vue';

createApp(ClientApp).mount('#kelola');
