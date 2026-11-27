/**
 * server/lib/files.ts — folder berkas PER UNDANGAN.
 *
 *   <FILES_DIR>/<slug>/publik/     logo, musik, foto, og.jpg → disajikan publik di /files/<slug>/<nama>
 *   <FILES_DIR>/<slug>/referensi/  bahan dari klien (foto, video, catatan) → HANYA bisa diunduh admin
 *
 * Dipanggil oleh: server/app.ts (menyajikan /files), server/routes/admin.ts (unggah/hapus/daftar),
 *                 server/lib/invitations.ts (menyalin berkas bawaan dari seed/).
 * Memanggil: node:fs, node:path.
 *
 * FILES_DIR diatur di .env (default: data/files). Di VPS sebaiknya di luar folder kode, mis. /srv/files/<aplikasi>.
 * Keamanan: nama berkas dibersihkan & dibatasi pola ketat (tidak bisa keluar folder), ekstensi dibatasi per jenis,
 * SVG/HTML tidak boleh diunggah (bisa berisi skrip), ukuran dibatasi dan diunggah secara streaming.
 */
import { createWriteStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, copyFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import type { Request } from 'express';

export type FileKind = 'publik' | 'referensi';
export const FILE_KINDS: FileKind[] = ['publik', 'referensi'];

export const DEFAULT_FILES_DIR = resolve(import.meta.dirname, '..', '..', 'data', 'files');

const IMAGE = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
const AUDIO = ['mp3', 'm4a', 'ogg', 'weba', 'wav', 'aac'];
export const ALLOWED: Record<FileKind, string[]> = {
  publik: [...IMAGE, ...AUDIO],
  referensi: [...IMAGE, ...AUDIO, 'mp4', 'mov', 'webm', 'pdf', 'txt', 'md', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'zip'],
};
export const MAX_BYTES: Record<FileKind, number> = { publik: 15 * 1024 * 1024, referensi: 200 * 1024 * 1024 };

export const MIME: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg', weba: 'audio/webm', wav: 'audio/wav', aac: 'audio/aac',
};

/** Bersihkan nama berkas dari pengguna: buang path, karakter aneh, rapikan spasi, ekstensi huruf kecil. */
export function cleanFileName(raw: string): string | null {
  const base = String(raw).split(/[\\/]/).pop() ?? '';
  const ext = extname(base).slice(1).toLowerCase();
  const stem = base
    .slice(0, base.length - (ext ? ext.length + 1 : 0))
    .normalize('NFKD')
    .replace(/[^\w .()-]+/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[^\w]+/, '')
    .trim()
    .slice(0, 100);
  if (!stem || !ext || !/^[a-z0-9]{2,5}$/.test(ext)) return null;
  return `${stem}.${ext}`;
}

export function extOf(name: string): string {
  return extname(name).slice(1).toLowerCase();
}

export class FileStore {
  readonly root: string;
  constructor(root: string) {
    this.root = root;
  }

  dir(slug: string, kind: FileKind): string {
    return join(this.root, slug, kind);
  }

  /** Path berkas yang aman, atau null bila nama tidak valid / tidak ada. */
  path(slug: string, kind: FileKind, name: string): string | null {
    const clean = cleanFileName(name);
    if (!clean || clean !== name) return null;
    const p = join(this.dir(slug, kind), clean);
    return existsSync(p) && statSync(p).isFile() ? p : null;
  }

  list(slug: string, kind: FileKind): { name: string; size: number; modified: string }[] {
    const d = this.dir(slug, kind);
    if (!existsSync(d)) return [];
    return readdirSync(d, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => {
        const st = statSync(join(d, e.name));
        return { name: e.name, size: st.size, modified: st.mtime.toISOString() };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  remove(slug: string, kind: FileKind, name: string): boolean {
    const p = this.path(slug, kind, name);
    if (!p) return false;
    rmSync(p);
    return true;
  }

  /**
   * Simpan isi request (body mentah) sebagai berkas, secara streaming. Ditulis ke berkas sementara dulu,
   * baru dipindah setelah lengkap → berkas lama tidak rusak bila unggahan terputus.
   */
  saveFromRequest(req: Request, slug: string, kind: FileKind, name: string): Promise<{ name: string; size: number }> {
    return new Promise((resolvePromise, reject) => {
      const clean = cleanFileName(name);
      if (!clean) return reject(new UploadError('Nama berkas tidak valid.'));
      if (!ALLOWED[kind].includes(extOf(clean))) {
        return reject(new UploadError(`Jenis berkas .${extOf(clean)} tidak diizinkan untuk folder ${kind}.`));
      }
      const declared = Number(req.headers['content-length'] ?? 0);
      if (declared > MAX_BYTES[kind]) return reject(new UploadError(`Berkas terlalu besar (maks ${MAX_BYTES[kind] / 1024 / 1024} MB).`));
      const dir = this.dir(slug, kind);
      mkdirSync(dir, { recursive: true });
      const tmp = join(dir, `.unggah-${process.pid}-${Date.now()}`);
      const out = createWriteStream(tmp);
      let size = 0;
      let failed = false;
      const fail = (err: Error) => {
        if (failed) return;
        failed = true;
        out.destroy();
        rmSync(tmp, { force: true });
        reject(err);
      };
      req.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_BYTES[kind]) {
          fail(new UploadError(`Berkas terlalu besar (maks ${MAX_BYTES[kind] / 1024 / 1024} MB).`));
          req.unpipe(out);
          req.resume();
        }
      });
      req.on('aborted', () => fail(new UploadError('Unggahan terputus.')));
      out.on('error', fail);
      out.on('finish', () => {
        if (failed) return;
        if (size === 0) return fail(new UploadError('Berkas kosong.'));
        renameSync(tmp, join(dir, clean));
        resolvePromise({ name: clean, size });
      });
      req.pipe(out);
    });
  }

  /** Salin isi folder sumber (mis. seed/<slug>/publik) ke folder undangan; berkas yang sudah ada tidak ditimpa. */
  seedFrom(source: string, slug: string, kind: FileKind): number {
    if (!existsSync(source)) return 0;
    const dir = this.dir(slug, kind);
    mkdirSync(dir, { recursive: true });
    let n = 0;
    for (const e of readdirSync(source, { withFileTypes: true })) {
      if (!e.isFile()) continue;
      const target = join(dir, e.name);
      if (existsSync(target)) continue;
      copyFileSync(join(source, e.name), target);
      n++;
    }
    return n;
  }
}

export class UploadError extends Error {}
