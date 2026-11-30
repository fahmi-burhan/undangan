/**
 * web/src/lib/reveal.ts — directive `v-reveal` untuk animasi muncul saat elemen masuk layar.
 *
 * Dipanggil oleh: undangan/main.ts & landing/main.ts (registrasi global), semua section (v-reveal, v-reveal:mask, dst).
 *                 App.vue memanggil startReveals() setelah tamu membuka undangan.
 * Memanggil: IntersectionObserver bawaan browser.
 *
 * Pemakaian:
 *   <h2 v-reveal:mask>          tirai kiri→kanan
 *   <p v-reveal="200">           fade-up dengan jeda 200 ms
 *   <div v-reveal:zoom / :blur / :draw>
 *
 * Kenapa menunggu startReveals()? Selama sampul menutupi layar, section pertama sebenarnya sudah
 * "terlihat" oleh observer — animasinya akan selesai di balik sampul dan tamu tidak melihatnya.
 */
import type { Directive } from 'vue';

const VARIANTS: Record<string, string> = {
  up: 'reveal',
  mask: 'reveal-mask',
  rtl: 'reveal-mask-rtl',
  zoom: 'reveal-zoom',
  blur: 'reveal-blur',
  draw: 'reveal-draw',
};

let started = false;
const pending = new Set<Element>();
/** Elemen yang sedang diamati (belum muncul). */
const watching = new Set<Element>();

const observer =
  typeof window !== 'undefined' && 'IntersectionObserver' in window
    ? new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) show(entry.target);
          }
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
      )
    : null;

function show(el: Element) {
  el.classList.add('is-in');
  observer?.unobserve(el);
  watching.delete(el);
}

function watch(el: Element) {
  if (!observer) return el.classList.add('is-in'); // browser sangat tua: langsung tampil
  watching.add(el);
  observer.observe(el);
}

/**
 * Elemen di dasar halaman (mis. cap pembuat di footer) tidak pernah melewati batas bawah -8% karena halaman
 * sudah tidak bisa digulir lagi → saat scroll mentok di bawah, munculkan semua yang sudah terlihat di layar.
 */
function revealAtEnd() {
  if (!watching.size) return;
  const doc = document.documentElement;
  if (window.scrollY + window.innerHeight < doc.scrollHeight - 4) return;
  for (const el of [...watching]) if (el.getBoundingClientRect().top < window.innerHeight) show(el);
}

export const vReveal: Directive<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    el.classList.add(VARIANTS[binding.arg ?? 'up'] ?? 'reveal');
    if (binding.value) el.style.setProperty('--d', `${binding.value}ms`);
    if (started) watch(el);
    else pending.add(el);
  },
  unmounted(el) {
    pending.delete(el);
    watching.delete(el);
    observer?.unobserve(el);
  },
};

/** Mulai mengamati semua elemen (dipanggil sekali saat undangan dibuka). */
export function startReveals() {
  if (started) return;
  started = true;
  for (const el of pending) watch(el);
  pending.clear();
  window.addEventListener('scroll', revealAtEnd, { passive: true });
}
