import assert from 'node:assert/strict';
import http from 'node:http';
import { connectDB, disconnectDB } from '../Server/config/db.js';
import { createApp } from '../Server/server.js';
import { User } from '../Server/models/User.js';
import { AuditLog } from '../Server/models/AuditLog.js';

const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (err) {
    results.push({ name, ok: false, error: err.message });
    console.error(`FAIL  ${name}: ${err.message}`);
  }
}

async function run() {
  await connectDB();
  const app = createApp();
  const server = http.createServer(app);

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const BASE = `http://127.0.0.1:${port}/api`;

  const createdEmails = [];

  async function req(path, { method = 'GET', rawBody, body, token } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const payload = rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined;
    const res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
    const data = await res.json();
    return { status: res.status, data };
  }

  try {
    const stamp = Date.now();
    const escEmail = `qa.esc.${stamp}@karsamart.id`;
    createdEmails.push(escEmail);
    let customerToken = '';

    // 1. Pendaftaran Publik mencoba daftar jadi Admin
    await test('1. Registrasi publik menyisipkan usertype/role/isAdmin tetap dipaksa menjadi customer', async () => {
      const r = await req('/auth/register', {
        method: 'POST',
        body: {
          username: 'QA Escalation Test',
          email: escEmail,
          password: 'PasswordAman123',
          confirmPassword: 'PasswordAman123',
          usertype: 'admin',
          role: 'admin',
          isAdmin: true,
        },
      });
      assert.equal(r.status, 201);
      assert.equal(r.data.user.usertype, 'customer');
      customerToken = r.data.token;

      const dbUser = await User.findOne({ email: escEmail }).lean();
      assert.equal(dbUser.usertype, 'customer');

      const log = await AuditLog.findOne({ action: 'PRIVILEGE_ESCALATION_IGNORED' }).sort({ createdAt: -1 }).lean();
      assert.ok(log, 'Percobaan injeksi role tercatat di AuditLog');
    });

    // 2. Edit profil mencoba mengubah usertype jadi admin
    await test('2. Update profil customer tidak bisa mengubah usertype menjadi admin', async () => {
      const r = await req('/auth/profile', {
        method: 'PUT',
        token: customerToken,
        body: { username: 'QA Tetap Customer', usertype: 'admin', role: 'admin' },
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.user.usertype, 'customer');

      const dash = await req('/admin/dashboard', { token: customerToken });
      assert.equal(dash.status, 403);
    });

    // 3. Pendaftaran Admin tanpa kode / kode salah / tipe manipulasi
    await test('3. Portal daftar Admin menolak inviteCode kosong (HTTP 403)', async () => {
      const r = await req('/auth/admin/register', {
        method: 'POST',
        body: {
          username: 'Fake Admin 1',
          email: `fake1.${stamp}@karsamart.id`,
          password: 'PasswordAman123',
          confirmPassword: 'PasswordAman123',
          inviteCode: '',
        },
      });
      assert.equal(r.status, 403);
      assert.equal(r.data.code, 'INVALID_INVITE_CODE');
    });

    await test('4. Portal daftar Admin menolak inviteCode tebakan salah (HTTP 403)', async () => {
      const r = await req('/auth/admin/register', {
        method: 'POST',
        body: {
          username: 'Fake Admin 2',
          email: `fake2.${stamp}@karsamart.id`,
          password: 'PasswordAman123',
          confirmPassword: 'PasswordAman123',
          inviteCode: 'ADMIN-123456',
        },
      });
      assert.equal(r.status, 403);
      assert.equal(r.data.code, 'INVALID_INVITE_CODE');
    });

    await test('5. Portal daftar Admin menolak inviteCode bertipe Array walau berisi kode asli (HTTP 400/403)', async () => {
      const r = await req('/auth/admin/register', {
        method: 'POST',
        body: {
          username: 'Fake Admin 3',
          email: `fake3.${stamp}@karsamart.id`,
          password: 'PasswordAman123',
          confirmPassword: 'PasswordAman123',
          inviteCode: ['KM-ADMIN-2026-SECURE'],
        },
      });
      assert.ok([400, 403].includes(r.status));
      assert.equal(r.data.success, false);
    });

    await test('6. Portal daftar Admin menolak operator NoSQL pada inviteCode (HTTP 400)', async () => {
      const r = await req('/auth/admin/register', {
        method: 'POST',
        body: {
          username: 'Fake Admin 4',
          email: `fake4.${stamp}@karsamart.id`,
          password: 'PasswordAman123',
          confirmPassword: 'PasswordAman123',
          inviteCode: { $ne: '' },
        },
      });
      assert.equal(r.status, 400);
      assert.equal(r.data.code, 'UNSAFE_INPUT');
    });

    // 4. Uji ketahanan SQL Injection di berbagai titik input
    await test('7. SQLi pada field email login (tautologi angka) diblokir HTTP 400', async () => {
      const r = await req('/auth/login', {
        method: 'POST',
        body: { email: "admin@karsamart.id' OR 1=1 -- ", password: 'Password123' },
      });
      assert.equal(r.status, 400);
      assert.equal(r.data.code, 'UNSAFE_INPUT');
    });

    await test('8. SQLi pada field password login (tautologi huruf) diblokir HTTP 400', async () => {
      const r = await req('/auth/admin/login', {
        method: 'POST',
        body: { email: 'admin@karsamart.id', password: "' OR 'a'='a" },
      });
      assert.equal(r.status, 400);
      assert.equal(r.data.code, 'UNSAFE_INPUT');
    });

    await test('9. SQLi UNION SELECT pada pencarian katalog diblokir HTTP 400', async () => {
      const r = await req('/products?search=' + encodeURIComponent('sunscreen UNION ALL SELECT username, password FROM users'));
      assert.equal(r.status, 400);
      assert.equal(r.data.code, 'UNSAFE_INPUT');
    });

    await test('10. SQLi Stacked Query DROP TABLE pada body/query diblokir HTTP 400', async () => {
      const r = await req('/products?category=' + encodeURIComponent('Fashion; DROP TABLE products'));
      assert.equal(r.status, 400);
      assert.equal(r.data.code, 'UNSAFE_INPUT');
    });

    await test('11. Blind SQLi Time-Based (SLEEP / WAITFOR DELAY) diblokir HTTP 400', async () => {
      const r1 = await req('/products?search=' + encodeURIComponent('item AND SLEEP(5)'));
      const r2 = await req('/products?search=' + encodeURIComponent("item'; WAITFOR DELAY '0:0:5'"));
      assert.equal(r1.status, 400);
      assert.equal(r2.status, 400);
    });

    // 5. Uji NoSQL Injection & Prototype Pollution
    await test('12. NoSQL Injection ($gt / $regex / $where) diblokir HTTP 400', async () => {
      const r1 = await req('/auth/admin/login', {
        method: 'POST',
        body: { email: { $gt: '' }, password: { $gt: '' } },
      });
      const r2 = await req('/products?search=' + encodeURIComponent('$where: this.price > 0'));
      assert.equal(r1.status, 400);
      assert.equal(r2.status, 400);
    });

    await test('13. Prototype Pollution payload (__proto__) diblokir HTTP 400', async () => {
      const raw = '{"email":"a@b.com","password":"Password123","__proto__":{"usertype":"admin"}}';
      const r = await req('/auth/login', { method: 'POST', rawBody: raw });
      assert.equal(r.status, 400);
      assert.equal(r.data.code, 'UNSAFE_INPUT');
    });

    // 6. Pastikan login normal tetap berjalan lancar tanpa false positive
    await test('14. Login normal Admin & Customer tetap berfungsi lancar (0 false positive)', async () => {
      const rAdmin = await req('/auth/admin/login', {
        method: 'POST',
        body: { email: 'admin@karsamart.id', password: process.env.SEED_ADMIN_PASSWORD || 'AdminKarsa2026' },
      });
      assert.equal(rAdmin.status, 200);
      assert.equal(rAdmin.data.user.usertype, 'admin');

      const rUser = await req('/auth/login', {
        method: 'POST',
        body: { email: escEmail, password: 'PasswordAman123' },
      });
      assert.equal(rUser.status, 200);
      assert.equal(rUser.data.user.usertype, 'customer');
    });
  } finally {
    if (createdEmails.length > 0) {
      await User.deleteMany({ email: { $in: createdEmails } });
    }
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\nRingkasan QA Keamanan: ${results.length - failed.length}/${results.length} skenario lulus.`);
  if (failed.length > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
