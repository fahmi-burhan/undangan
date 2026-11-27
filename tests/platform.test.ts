/**
 * tests/platform.test.ts — uji platform banyak undangan: migrasi data lama, undangan bawaan (seed), isolasi
 * antar undangan, status draf/contoh, konten dari database, berkas per undangan, buat undangan baru,
 * halaman kelola klien, tema, halaman (landing, undangan, 404), pengaturan admin, tamu dari panel.
 * Jalankan: npm test
 * Memanggil: tests/helpers.ts, server/db.ts, supertest.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import request from 'supertest';
import { makeApp, rsvpBody, ADMIN_PASSWORD, R } from './helpers.ts';
import { openDb } from '../server/db.ts';

type App = Parameters<typeof request>[0];

async function login(app: App) {
  const agent = request.agent(app);
  assert.equal((await agent.post('/api/admin/login').send({ password: ADMIN_PASSWORD })).status, 200);
  return agent;
}

const sql001 = () => readFileSync(join(import.meta.dirname, '..', 'server', 'migrations', '001_init.sql'), 'utf8');

test('migrasi 001 → terbaru: data lama pindah utuh ke undangan zahroh-husein, konten diisi dari seed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'undangan-mig-'));
  const file = join(dir, 'lama.db');
  try {
    const old = new Database(file);
    old.pragma('foreign_keys = ON');
    old.exec(`CREATE TABLE schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT '')`);
    old.exec(sql001());
    old.prepare("INSERT INTO schema_migrations (version) VALUES ('001_init.sql')").run();
    old.prepare("INSERT INTO guests (code, name, max_pax) VALUES ('ABCDEF23', 'Pak Ahmad', 3)").run();
    old.prepare(
      `INSERT INTO rsvps (guest_id, submission_id, name, attendance, pax, message, ip_hash, created_at, updated_at)
       VALUES (1, 'sub-1', 'Pak Ahmad', 'hadir', 2, 'Barakallah', 'x', '2026-11-01T00:00:00Z', '2026-11-01T00:00:00Z')`,
    ).run();
    old.prepare("INSERT INTO rsvp_sessions (rsvp_id, session_key) VALUES (1, 'akad')").run();
    old.close();

    const db = openDb(file); // menjalankan 002 & 003
    const inv = db.prepare("SELECT * FROM invitations WHERE slug = 'zahroh-husein'").get() as { id: number; rsvp_close_at: string; status: string; theme: string };
    assert.equal(inv.status, 'aktif');
    assert.equal(inv.theme, 'hydrangea');
    assert.equal(inv.rsvp_close_at, '2027-01-03T23:59:59+07:00');
    assert.deepEqual(db.prepare('SELECT invitation_id, code, name FROM guests').all(), [{ invitation_id: inv.id, code: 'ABCDEF23', name: 'Pak Ahmad' }]);
    assert.deepEqual(db.prepare('SELECT invitation_id, guest_id, pax FROM rsvps').get(), { invitation_id: inv.id, guest_id: 1, pax: 2 });
    assert.equal((db.pragma('foreign_key_check') as unknown[]).length, 0);
    db.close();

    // Server start mengisi konten yang masih kosong dari seed/, tanpa menyentuh data tamu.
    const { app, db: db2 } = makeApp(undefined, file);
    assert.ok(db2.prepare("SELECT content FROM invitations WHERE slug = 'zahroh-husein'").pluck().get());
    assert.equal(db2.prepare('SELECT COUNT(*) FROM guests').pluck().get(), 1);
    assert.ok(app);
    db2.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('seed: undangan bawaan terdaftar dengan konten; konten yang sudah diubah tidak ditimpa saat restart', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'undangan-seed-'));
  const file = join(dir, 'a.db');
  try {
    const first = makeApp(undefined, file);
    assert.deepEqual(first.db.prepare('SELECT slug, status FROM invitations ORDER BY id').all(), [
      { slug: 'zahroh-husein', status: 'aktif' },
      { slug: 'contoh', status: 'contoh' },
    ]);
    const agent = await login(first.app);
    const content = (await agent.get('/api/admin/invitations/1/content')).body.content;
    content.venue.name = 'Gedung Baru';
    assert.equal((await agent.put('/api/admin/invitations/1/content').send({ content })).status, 200);
    first.db.close();
    const second = makeApp(undefined, file);
    const saved = JSON.parse(second.db.prepare('SELECT content FROM invitations WHERE id = 1').pluck().get() as string);
    assert.equal(saved.venue.name, 'Gedung Baru');
    second.db.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('konten: divalidasi server; logo/musik harus berkas yang sudah diunggah', async () => {
  const { app } = makeApp();
  const agent = await login(app);
  const content = (await agent.get('/api/admin/invitations/1/content')).body.content;
  const bad = structuredClone(content);
  bad.couple.groom.fullName = '';
  const r1 = await agent.put('/api/admin/invitations/1/content').send({ content: bad });
  assert.equal(r1.status, 400);
  assert.match(r1.body.error, /Nama lengkap mempelai pria wajib diisi/);
  const bad2 = structuredClone(content);
  bad2.sessions[0].end = bad2.sessions[0].start;
  assert.equal((await agent.put('/api/admin/invitations/1/content').send({ content: bad2 })).status, 400);
  const bad3 = structuredClone(content);
  bad3.music = { file: 'tidak-ada.mp3', title: 'x', credit: '' };
  const r3 = await agent.put('/api/admin/invitations/1/content').send({ content: bad3 });
  assert.equal(r3.status, 400);
  assert.match(r3.body.error, /tidak-ada\.mp3/);
  assert.equal((await request(app).put('/api/admin/invitations/1/content').send({ content })).status, 401);
});

test('berkas: unggah publik tampil di /files, referensi pribadi, jenis berbahaya ditolak', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'undangan-up-'));
  try {
    const { app } = makeApp(undefined, ':memory:', { filesDir: dir });
    const agent = await login(app);
    const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
    const up = await agent.put('/api/admin/invitations/1/files/publik/Logo Baru.PNG').set('Content-Type', 'application/octet-stream').send(png);
    assert.equal(up.status, 201);
    assert.equal(up.body.name, 'Logo Baru.png');
    const pub = await request(app).get('/files/zahroh-husein/Logo%20Baru.png');
    assert.equal(pub.status, 200);
    assert.equal(pub.headers['content-type'], 'image/png');
    // Seed: logo & musik bawaan ikut tersalin.
    assert.equal((await request(app).get('/files/zahroh-husein/musik.m4a')).status, 200);

    await agent.put('/api/admin/invitations/1/files/referensi/catatan.txt').set('Content-Type', 'application/octet-stream').send(Buffer.from('revisi'));
    assert.equal((await request(app).get('/files/zahroh-husein/catatan.txt')).status, 404);
    const ref = await agent.get('/api/admin/invitations/1/files/referensi/catatan.txt');
    assert.equal(ref.status, 200);
    assert.match(String(ref.headers['content-disposition']), /attachment/);

    for (const name of ['x.svg', 'x.html', 'x.js']) {
      const r = await agent.put(`/api/admin/invitations/1/files/publik/${name}`).set('Content-Type', 'application/octet-stream').send(Buffer.from('<svg/>'));
      assert.equal(r.status, 400, `${name} → ${r.status}`);
    }
    // Upaya keluar folder dinetralkan: hanya nama berkas terakhir yang dipakai, tetap di folder undangan.
    const trav = await agent.put('/api/admin/invitations/1/files/publik/..%2F..%2Fetc.png').set('Content-Type', 'application/octet-stream').send(png);
    assert.equal(trav.body.name, 'etc.png');
    assert.ok(readFileSync(join(dir, 'zahroh-husein', 'publik', 'etc.png')).length > 0);
    // Berkas yang sedang dipakai sebagai musik tidak bisa dihapus.
    assert.equal((await agent.delete('/api/admin/invitations/1/files/publik/musik.m4a')).status, 409);
    assert.equal((await agent.delete('/api/admin/invitations/1/files/publik/Logo%20Baru.png')).status, 200);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('buat undangan baru dari panel: draf, slug unik & valid, tema bisa diganti', async () => {
  const { app } = makeApp();
  const agent = await login(app);
  const res = await agent.post('/api/admin/invitations').send({ slug: 'aisyah-fulan', groom: 'Fulan', bride: 'Aisyah', theme: 'sage' });
  assert.equal(res.status, 201);
  const id = res.body.id;
  const d = (await agent.get(`/api/admin/invitations/${id}`)).body.invitation;
  assert.equal(d.status, 'draf');
  assert.equal(d.theme, 'sage');
  assert.equal(d.title, 'Fulan & Aisyah');
  assert.equal((await request(app).get('/api/i/aisyah-fulan/rsvp/status')).status, 404); // draf tertutup
  assert.equal((await agent.post('/api/admin/invitations').send({ slug: 'aisyah-fulan', groom: 'A', bride: 'B', theme: 'sage' })).status, 409);
  assert.equal((await agent.post('/api/admin/invitations').send({ slug: 'admin', groom: 'A', bride: 'B', theme: 'sage' })).status, 400);
  assert.equal((await agent.post('/api/admin/invitations').send({ slug: 'x-y-z', groom: 'A', bride: 'B', theme: 'neon' })).status, 400);
  assert.equal((await agent.patch(`/api/admin/invitations/${id}`).send({ theme: 'lilac', status: 'aktif' })).status, 200);
  assert.equal((await request(app).get('/api/i/aisyah-fulan/content')).body.theme, 'lilac');
});

test('undangan contoh: RSVP divalidasi tetapi TIDAK disimpan', async () => {
  const { app, db, clock } = makeApp();
  const ok = await request(app).post('/api/i/contoh/rsvp').send(rsvpBody(clock.now));
  assert.equal(ok.status, 201);
  assert.equal(ok.body.demo, true);
  assert.equal(db.prepare('SELECT COUNT(*) FROM rsvps').pluck().get(), 0);
  assert.equal((await request(app).post('/api/i/contoh/rsvp').send(rsvpBody(clock.now, { pax: 9 }))).status, 400);
  assert.equal((await request(app).get('/api/i/contoh/rsvp/status')).body.demo, true);
});

test('isolasi: tamu & ucapan satu undangan tidak terlihat di undangan lain; slug asing → 404', async () => {
  const { app, db, clock } = makeApp();
  db.prepare("UPDATE invitations SET status = 'aktif' WHERE slug = 'contoh'").run();
  db.prepare("INSERT INTO guests (invitation_id, code, name, max_pax) VALUES (1, 'KODEZH01', 'Tamu ZH', 4)").run();
  assert.equal((await request(app).get(`${R}/guest/KODEZH01`)).status, 200);
  assert.equal((await request(app).get('/api/i/contoh/guest/KODEZH01')).status, 404);
  await request(app).post(`${R}/rsvp`).send(rsvpBody(clock.now, { message: 'Doa untuk ZH' }));
  assert.equal((await request(app).get(`${R}/wishes`)).body.total, 1);
  assert.equal((await request(app).get('/api/i/contoh/wishes')).body.total, 0);
  const over = await request(app).post('/api/i/contoh/rsvp').send(rsvpBody(clock.now, { guestCode: 'KODEZH01', pax: 4 }));
  assert.equal(over.status, 400);
  assert.equal((await request(app).get('/api/i/tidak-ada/rsvp/status')).status, 404);
});

test('status draf: tertutup bagi publik, terbuka bagi admin (pratinjau); pengaturan diubah dari panel', async () => {
  const { app } = makeApp();
  const agent = await login(app);
  assert.equal((await agent.patch('/api/admin/invitations/1').send({ status: 'draf' })).status, 200);
  assert.equal((await request(app).get(`${R}/rsvp/status`)).status, 404);
  assert.equal((await agent.get(`${R}/rsvp/status`)).status, 200);
  assert.equal((await agent.patch('/api/admin/invitations/1').send({ status: 'bocor' })).status, 400);
  const res = await agent.patch('/api/admin/invitations/1').send({ status: 'aktif', rsvpCloseAt: '2026-12-31T23:59:00+07:00', defaultMaxPax: 3 });
  assert.equal(res.status, 200);
  assert.equal(res.body.invitation.defaultMaxPax, 3);
  const st = (await request(app).get(`${R}/rsvp/status`)).body;
  assert.equal(st.deadline, '2026-12-31T23:59:00+07:00');
  assert.equal(st.defaultMaxPax, 3);
});

test('halaman kelola klien: kata sandi per undangan, hanya undangannya sendiri, tanpa akses admin', async () => {
  const { app, clock } = makeApp();
  const admin = await login(app);
  // Belum ada akses → login klien ditolak dengan pesan jelas.
  assert.equal((await request(app).post('/api/kelola/zahroh-husein/login').send({ password: 'apa-saja-123' })).status, 403);
  assert.equal((await admin.put('/api/admin/invitations/1/client-password').send({ password: 'pendek' })).status, 400);
  assert.equal((await admin.put('/api/admin/invitations/1/client-password').send({ password: 'rahasia-klien-1' })).status, 200);
  assert.equal((await request(app).get('/api/kelola/zahroh-husein/info')).body.ready, true);

  const client = request.agent(app);
  assert.equal((await client.get('/api/kelola/zahroh-husein/rsvps')).status, 401);
  assert.equal((await client.post('/api/kelola/zahroh-husein/login').send({ password: 'salah-sekali' })).status, 401);
  assert.equal((await client.post('/api/kelola/zahroh-husein/login').send({ password: 'rahasia-klien-1' })).status, 200);

  await request(app).post(`${R}/rsvp`).send(rsvpBody(clock.now, { message: 'Selamat' }));
  const list = await client.get('/api/kelola/zahroh-husein/rsvps');
  assert.equal(list.status, 200);
  assert.equal(list.body.items.length, 1);
  assert.equal((await client.patch(`/api/kelola/zahroh-husein/rsvps/${list.body.items[0].id}`).send({ hidden: true })).status, 200);
  assert.equal((await client.post('/api/kelola/zahroh-husein/guests').send({ name: 'Tamu Klien', maxPax: 2 })).status, 201);
  assert.equal((await client.get('/api/kelola/zahroh-husein/export.csv')).status, 200);

  // Sesi klien tidak berlaku untuk undangan lain maupun API admin.
  assert.equal((await client.get('/api/kelola/contoh/rsvps')).status, 401);
  assert.equal((await client.get('/api/admin/invitations')).status, 401);
  assert.equal((await client.patch('/api/admin/invitations/1').send({ status: 'arsip' })).status, 401);
  // Admin mengganti kata sandi → sesi klien lama berakhir.
  await admin.put('/api/admin/invitations/1/client-password').send({ password: 'kata-sandi-baru-2' });
  assert.equal((await client.get('/api/kelola/zahroh-husein/rsvps')).status, 401);
});

test('panel: tambah, impor, ubah, hapus tamu; nama ganda ditolak; hapus RSVP', async () => {
  const { app, db, clock } = makeApp();
  const agent = await login(app);
  const base = '/api/admin/invitations/1/guests';
  assert.equal((await agent.post(base).send({ name: 'Ustadz Fulan', maxPax: 2 })).status, 201);
  assert.equal((await agent.post(base).send({ name: 'Ustadz Fulan', maxPax: 2 })).status, 409);
  assert.equal((await agent.post(base).send({ name: '   ', maxPax: 2 })).status, 400);
  const imp = await agent.post(`${base}/import`).send({ text: 'nama,maks_orang\nKeluarga Pak RT,5\n"Bu Ani, S.Pd.",\nUstadz Fulan,3\nTanpa Kuota,abc' });
  assert.equal(imp.body.added, 2);
  assert.equal(imp.body.updated, 1);
  assert.equal(imp.body.skipped.length, 1);
  const list = (await agent.get(base)).body.items as { id: number; name: string; maxPax: number; link: string }[];
  assert.deepEqual(list.map((g) => g.name), ['Bu Ani, S.Pd.', 'Keluarga Pak RT', 'Ustadz Fulan']);
  assert.equal(list.find((g) => g.name === 'Bu Ani, S.Pd.')!.maxPax, 2);
  assert.match(list[0].link, /\/zahroh-husein\?to=/);
  const fulan = list.find((g) => g.name === 'Ustadz Fulan')!;
  assert.equal((await agent.patch(`${base}/${fulan.id}`).send({ name: 'Ustadz Fulan, Lc.', maxPax: 4 })).status, 200);
  assert.equal((await agent.delete(`${base}/${fulan.id}`)).status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) FROM guests').pluck().get(), 2);

  await request(app).post(`${R}/rsvp`).send(rsvpBody(clock.now));
  const [r] = (await agent.get('/api/admin/invitations/1/rsvps')).body.items;
  assert.equal((await agent.delete(`/api/admin/invitations/2/rsvps/${r.id}`)).status, 404);
  assert.equal((await agent.delete(`/api/admin/invitations/1/rsvps/${r.id}`)).status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) FROM rsvp_sessions').pluck().get(), 0);
});

test('pengaturan situs: nomor WhatsApp dinormalkan (08… → 628…) dan tampil di /api/site', async () => {
  const { app } = makeApp();
  assert.equal((await request(app).get('/api/site')).body.whatsapp, null);
  const agent = await login(app);
  assert.equal((await agent.put('/api/admin/settings').send({ whatsapp: '0812-3456-7890' })).body.whatsapp, '6281234567890');
  assert.equal((await request(app).get('/api/site')).body.whatsapp, '6281234567890');
  assert.equal((await agent.put('/api/admin/settings').send({ whatsapp: '12345' })).status, 400);
  assert.equal((await request(app).put('/api/admin/settings').send({ whatsapp: '' })).status, 401);
});

test('halaman: landing, undangan dengan data & OG per undangan, kelola klien, 404', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'undangan-dist-'));
  try {
    mkdirSync(join(dir, 'assets'));
    writeFileSync(join(dir, 'index.html'), '<html>LANDING</html>');
    writeFileSync(join(dir, 'admin.html'), '<html>ADMIN</html>');
    writeFileSync(join(dir, 'kelola.html'), '<html>KELOLA</html>');
    writeFileSync(join(dir, 'invite.html'), '<html><title>%OG_TITLE%</title><meta property="og:image" content="%OG_IMAGE%"><!--UNDANGAN_DATA--></html>');
    const { app, db } = makeApp(undefined, ':memory:', { distDir: dir });

    const landing = await request(app).get('/');
    assert.match(landing.text, /LANDING/);
    assert.equal(landing.headers['x-robots-tag'], undefined);

    const inv = await request(app).get('/zahroh-husein?to=Budi&g=ABC');
    assert.equal(inv.status, 200);
    assert.match(inv.text, /<title>Undangan Walimah · Husein &amp; Zahroh<\/title>/);
    assert.match(inv.text, /https:\/\/undangan\.contoh\.test\/files\/zahroh-husein\/og\.jpg/);
    const data = JSON.parse(inv.text.match(/<script id="undangan-data" type="application\/json">(.*?)<\/script>/)![1]);
    assert.equal(data.slug, 'zahroh-husein');
    assert.equal(data.theme, 'hydrangea');
    assert.equal(data.themePreview, false);
    assert.equal(data.content.couple.bride.fullName, 'Nushoibah Azzahroh');
    assert.equal(inv.headers['x-robots-tag'], 'noindex, nofollow');

    // Teks berisi "</script>" tidak bisa menutup tag data.
    const content = JSON.parse(db.prepare('SELECT content FROM invitations WHERE id = 1').pluck().get() as string);
    content.cover.apology = '</script><script>alert(1)</script>';
    db.prepare('UPDATE invitations SET content = ? WHERE id = 1').run(JSON.stringify(content));
    const safe = await request(app).get('/zahroh-husein');
    assert.equal(safe.text.match(/<\/script>/g)?.length, 1);

    assert.equal((await request(app).get('/Zahroh-Husein?to=A')).headers.location, '/zahroh-husein?to=A');
    const contoh = await request(app).get('/contoh');
    assert.match(contoh.text, /Fulan &amp; Fulanah/);
    assert.match(contoh.text, /"themePreview":true/);
    assert.match((await request(app).get('/zahroh-husein/admin')).text, /KELOLA/);
    assert.equal((await request(app).get('/tidak-ada/admin')).status, 404);
    assert.match((await request(app).get('/admin')).text, /ADMIN/);
    assert.equal((await request(app).get('/invite.html')).status, 404);
    assert.equal((await request(app).get('/kelola.html')).status, 404);
    assert.equal((await request(app).get('/tidak-ada')).status, 404);
    db.prepare("UPDATE invitations SET status = 'arsip' WHERE slug = 'zahroh-husein'").run();
    assert.equal((await request(app).get('/zahroh-husein')).status, 404);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('alamat utama situs: dasar tautan tamu & undangan; bawaan undangan.sahoor.cloud bila server lokal; bisa diganti dari panel', async () => {
  const { db } = makeApp();
  const { siteUrl } = await import('../server/lib/invitations.ts');
  assert.equal(siteUrl(db, 'http://localhost:4234'), 'https://undangan.sahoor.cloud');
  assert.equal(siteUrl(db, ''), 'https://undangan.sahoor.cloud');

  const { app } = makeApp();
  const agent = await login(app);
  await agent.post('/api/admin/invitations/1/guests').send({ name: 'Pak Budi', maxPax: 2 });
  assert.match((await agent.get('/api/admin/invitations/1/guests')).body.items[0].link, /^https:\/\/undangan\.contoh\.test\/zahroh-husein\?to=Pak%20Budi&g=/);

  assert.equal((await agent.put('/api/admin/settings').send({ whatsapp: '', siteUrl: 'http://domain.id' })).status, 400);
  assert.equal((await agent.put('/api/admin/settings').send({ whatsapp: '', siteUrl: 'https://Undangan-Baru.ID/' })).body.siteUrl, 'https://undangan-baru.id');
  const g = (await agent.get('/api/admin/invitations/1/guests')).body.items[0];
  assert.match(g.link, /^https:\/\/undangan-baru\.id\/zahroh-husein\?to=Pak%20Budi&g=/);
  assert.match(g.whatsappText, /https:\/\/undangan-baru\.id\/zahroh-husein/);
  assert.equal((await agent.get('/api/admin/invitations/1')).body.invitation.url, 'https://undangan-baru.id/zahroh-husein');
  // Dikosongkan → kembali ke PUBLIC_BASE_URL/bawaan.
  assert.equal((await agent.put('/api/admin/settings').send({ whatsapp: '', siteUrl: '' })).body.siteUrl, 'https://undangan.contoh.test');
});

test('template pesan WhatsApp: bawaan, diubah admin/klien, penanda diganti, {tautan} wajib', async () => {
  const { app } = makeApp();
  const agent = await login(app);
  const base = '/api/admin/invitations/1';
  await agent.post(`${base}/guests`).send({ name: 'Pak Budi', maxPax: 2 });
  const def = (await agent.get(`${base}/wa-template`)).body;
  assert.equal(def.template, def.default);
  assert.match((await agent.get(`${base}/guests`)).body.items[0].whatsappText, /^Kepada Yth\. Pak Budi/);

  assert.equal((await agent.put(`${base}/wa-template`).send({ template: 'Halo {nama} tanpa tautan' })).status, 400);
  assert.equal((await agent.put(`${base}/wa-template`).send({ template: "Assalamu'alaikum {nama},\nundangan {pasangan} di {tempat}:\n{tautan}" })).status, 200);
  const msg = (await agent.get(`${base}/guests`)).body.items[0].whatsappText as string;
  assert.match(msg, /^Assalamu'alaikum Pak Budi,\nundangan Husein & Zahroh di Masjid Raya Al-Muttaqin:\nhttps:\/\/undangan\.contoh\.test\/zahroh-husein\?to=Pak%20Budi&g=/);

  // Klien bisa mengubah template undangannya sendiri.
  await agent.put(`${base}/client-password`).send({ password: 'rahasia-klien-1' });
  const client = request.agent(app);
  await client.post('/api/kelola/zahroh-husein/login').send({ password: 'rahasia-klien-1' });
  assert.equal((await client.put('/api/kelola/zahroh-husein/wa-template').send({ template: '' })).status, 200); // kosong = bawaan
  assert.equal((await agent.get(`${base}/wa-template`)).body.template, def.default);
});
