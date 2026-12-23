import assert from 'node:assert/strict';

const BASE = process.env.API_BASE || 'http://127.0.0.1:8000/api';
const ADMIN_INVITE = process.env.ADMIN_INVITE_CODE || 'KM-ADMIN-2026-SECURE';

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

async function req(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data, headers: res.headers };
}

async function run() {
  const stamp = Date.now();
  const userEmail = `uji.user.${stamp}@karsamart.id`;
  const adminTestEmail = `uji.admin.${stamp}@karsamart.id`;
  const pass = 'AmanBanget2026';

  let customerToken = '';
  let adminToken = '';
  let sampleProduct = null;
  let createdOrderId = '';
  let initialStock = 0;
  let createdProductId = '';

  await test('Health check API', async () => {
    const r = await req('/health');
    assert.equal(r.status, 200);
    assert.equal(r.data.status, 'ok');
  });

  await test('Store config & banners tersedia', async () => {
    const r = await req('/store/config');
    assert.equal(r.status, 200);
    assert.ok(r.data.config.categories.length >= 6);
  });

  await test('Katalog produk memiliki >= 25 item', async () => {
    const r = await req('/products?limit=40');
    assert.equal(r.status, 200);
    assert.ok(r.data.products.length >= 25, `Hanya ${r.data.products.length} produk`);
    sampleProduct = r.data.products.find((p) => p.stock >= 5);
    assert.ok(sampleProduct, 'Harus ada produk dengan stok >= 5');
    initialStock = sampleProduct.stock;
  });

  await test('NoSQL $-operator injection diblokir (HTTP 400)', async () => {
    const r = await req('/auth/login', {
      method: 'POST',
      body: { email: { $ne: '' }, password: 'x' },
    });
    assert.equal(r.status, 400);
    assert.equal(r.data.code, 'UNSAFE_INPUT');
  });

  await test('SQL injection diblokir (HTTP 400)', async () => {
    const r = await req("/products?search=" + encodeURIComponent("' OR 1=1 --"));
    assert.equal(r.status, 400);
    assert.equal(r.data.code, 'UNSAFE_INPUT');
  });

  await test('Registrasi publik mengabaikan usertype admin & selalu jadi customer', async () => {
    const r = await req('/auth/register', {
      method: 'POST',
      body: {
        username: 'Penguji Publik',
        email: userEmail,
        password: pass,
        confirmPassword: pass,
        usertype: 'admin',
      },
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.user.usertype, 'customer');
    assert.equal(r.data.user.password, undefined);
    customerToken = r.data.token;
  });

  await test('Registrasi admin dengan kode salah ditolak (HTTP 403)', async () => {
    const r = await req('/auth/admin/register', {
      method: 'POST',
      body: {
        username: 'Penyusup',
        email: `bad.${stamp}@karsamart.id`,
        password: pass,
        confirmPassword: pass,
        inviteCode: 'KODE-SALAH-123',
      },
    });
    assert.equal(r.status, 403);
  });

  await test('Registrasi admin dengan kode otorisasi benar berhasil (HTTP 201)', async () => {
    const r = await req('/auth/admin/register', {
      method: 'POST',
      body: {
        username: 'Admin Uji',
        email: adminTestEmail,
        password: pass,
        confirmPassword: pass,
        inviteCode: ADMIN_INVITE,
      },
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.user.usertype, 'admin');
    adminToken = r.data.token;
  });

  await test('Salah portal: customer login di portal admin -> HTTP 403', async () => {
    const r = await req('/auth/admin/login', {
      method: 'POST',
      body: { email: userEmail, password: pass },
    });
    assert.equal(r.status, 403);
  });

  await test('Salah portal: admin login di portal customer -> HTTP 403', async () => {
    const r = await req('/auth/login', {
      method: 'POST',
      body: { email: adminTestEmail, password: pass },
    });
    assert.equal(r.status, 403);
  });

  await test('Customer tidak boleh akses endpoint admin -> HTTP 403', async () => {
    const r = await req('/admin/dashboard', { token: customerToken });
    assert.equal(r.status, 403);
  });

  await test('Tambah keranjang & checkout server-authoritative (mengabaikan manipulasi harga)', async () => {
    const addRes = await req('/cart', {
      method: 'POST',
      token: customerToken,
      body: { productId: sampleProduct._id, size: sampleProduct.sizes[0], quantity: 2 },
    });
    assert.equal(addRes.status, 201);

    const coRes = await req('/orders/checkout', {
      method: 'POST',
      token: customerToken,
      body: {
        name: 'Penguji Publik',
        email: userEmail,
        mobile: '081234567899',
        address: 'Jl. Merdeka Barat No. 12, Gambir, Jakarta Pusat',
        pincode: '10110',
        paymentMethod: 'QRIS',
        mode: 'cart',
        // Percobaan manipulasi harga dari client
        price: 1,
        discount: 99,
        totalAmount: 1,
      },
    });
    assert.equal(coRes.status, 201);
    const created = coRes.data.orders[0];
    createdOrderId = created._id;
    const expectedUnit = Math.round(sampleProduct.price * (1 - (sampleProduct.discount || 0) / 100));
    assert.equal(created.price, expectedUnit, 'Harga satuan harus berasal dari database');
    assert.ok(created.totalAmount >= expectedUnit * 2, 'Total harus dihitung di server');
  });

  await test('Stok berkurang setelah checkout', async () => {
    const r = await req(`/products/${sampleProduct._id}`);
    assert.equal(r.status, 200);
    assert.equal(r.data.product.stock, initialStock - 2);
  });

  await test('Konfirmasi pembayaran -> paymentStatus paid', async () => {
    const r = await req(`/orders/${createdOrderId}/confirm-payment`, {
      method: 'PATCH',
      token: customerToken,
    });
    assert.equal(r.status, 200);
    assert.equal(r.data.order.paymentStatus, 'paid');
  });

  await test('Pembatalan order -> cancelled, refunded, & stok kembali otomatis', async () => {
    const cancelRes = await req(`/orders/${createdOrderId}/cancel`, {
      method: 'PATCH',
      token: customerToken,
      body: { reason: 'Pengujian pembatalan otomatis' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.order.orderStatus, 'cancelled');
    assert.equal(cancelRes.data.order.paymentStatus, 'refunded');

    const prodRes = await req(`/products/${sampleProduct._id}`);
    assert.equal(prodRes.data.product.stock, initialStock);
  });

  await test('Admin CRUD Produk (POST -> PUT -> DELETE)', async () => {
    const createRes = await req('/admin/products', {
      method: 'POST',
      token: adminToken,
      body: {
        title: 'Produk Uji E2E KarsaMart',
        brand: 'Uji Lab',
        description: 'Produk sementara untuk verifikasi alur CRUD admin backend.',
        category: 'Gadget & Setup',
        gender: 'Unisex',
        price: 150000,
        discount: 10,
        stock: 5,
        sizes: ['All Size'],
        mainImg: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600',
      },
    });
    assert.equal(createRes.status, 201);
    createdProductId = createRes.data.product._id;

    const putRes = await req(`/admin/products/${createdProductId}`, {
      method: 'PUT',
      token: adminToken,
      body: { price: 175000, discount: 15 },
    });
    assert.equal(putRes.status, 200);
    assert.equal(putRes.data.product.price, 175000);

    const delRes = await req(`/admin/products/${createdProductId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delRes.status, 200);
  });

  await test('Admin dashboard & export CSV bekerja', async () => {
    const dash = await req('/admin/dashboard', { token: adminToken });
    assert.equal(dash.status, 200);
    const csv = await req('/admin/orders/export', { token: adminToken });
    assert.equal(csv.status, 200);
    assert.ok(String(csv.data).includes('Kode Pesanan'));
  });

  await test('Server-side logout blacklist -> token lama ditolak (HTTP 401)', async () => {
    const lo = await req('/auth/logout', { method: 'POST', token: customerToken });
    assert.equal(lo.status, 200);
    const me = await req('/auth/me', { token: customerToken });
    assert.equal(me.status, 401);
    assert.equal(me.data.code, 'TOKEN_REVOKED');
  });

  await test('Brute-force lockout 5x gagal login -> HTTP 429', async () => {
    const lockEmail = `brute.${stamp}@karsamart.id`;
    const reg = await req('/auth/register', {
      method: 'POST',
      body: {
        username: 'Uji Brute',
        email: lockEmail,
        password: pass,
        confirmPassword: pass,
      },
    });
    assert.equal(reg.status, 201);

    let lastStatus = 0;
    for (let i = 1; i <= 5; i++) {
      const attempt = await req('/auth/login', {
        method: 'POST',
        body: { email: lockEmail, password: `Salah${i}234` },
      });
      lastStatus = attempt.status;
    }
    assert.equal(lastStatus, 429, `Percobaan ke-5 mengembalikan ${lastStatus}`);
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`\nRingkasan: ${results.length - failed.length}/${results.length} test lulus.`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
