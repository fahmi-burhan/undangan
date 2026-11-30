/**
 * web/src/undangan/components/bandContext.ts — kunci provide/inject warna latar bagian SEBELUMNYA.
 * Dipanggil oleh: SectionFrame.vue (provide), BandSection.vue (inject).
 */
import type { InjectionKey } from 'vue';

export type Tone = 'paper' | 'cream';
export const BAND_FROM: InjectionKey<Tone> = Symbol('band-from');
