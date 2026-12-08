import test from 'node:test';
import assert from 'node:assert/strict';
import { validateOrder } from './netlify/server/data/order-submission.js';
import { createApp } from './server.js';

const books = [
  { id: 21, title: 'Book One', price: 120000, stock: 3 },
  { id: 22, title: 'Book Two', price: null, stock: null },
  { id: 23, title: 'E-reader', price: 800000, stock: 1, productType: 'ereader' },
];
const validInput = {
  customer: { name: '  Nguyen An ', phone: '0912345678', address: '  Hanoi ' },
  deviceId: '4c4a428a-e9a5-4ae3-9377-805b6fb35da2',
  items: [{ productId: 21, quantity: 2 }],
};

test('validates customer details and calculates product totals from the catalog', () => {
  const order = validateOrder(validInput, books);

  assert.deepEqual(order.customer, { name: 'Nguyen An', phone: '0912345678', address: 'Hanoi' });
  assert.equal(order.items[0].lineTotal, 240000);
  assert.equal(order.shippingFee, 20000);
  assert.equal(order.total, 260000);
  assert.equal(order.items[0].title, 'Book One');
  assert.equal(order.deviceId, validInput.deviceId);
  assert.ok(order.orderId);
});

test('applies discounts before shipping and waives shipping with FREESHIP', () => {
  const discountedOrder = validateOrder({ ...validInput, voucher: 'SALE5' }, books);
  const freeShippingOrder = validateOrder({ ...validInput, voucher: 'FREESHIP' }, books);

  assert.equal(discountedOrder.total, 248000);
  assert.equal(freeShippingOrder.shippingFee, 0);
  assert.equal(freeShippingOrder.total, 240000);
});

test('rejects invalid customer data, unknown products, and quantities above stock', () => {
  assert.throws(() => validateOrder({ ...validInput, customer: { ...validInput.customer, phone: '123' } }, books), /Số điện thoại/);
  assert.throws(() => validateOrder({ ...validInput, items: [{ productId: 99, quantity: 1 }] }, books), /Sản phẩm/);
  assert.throws(() => validateOrder({ ...validInput, items: [{ productId: 21, quantity: 4 }] }, books), /tồn kho/);
});

test('requires a valid device ID and at least two books when a voucher is used', () => {
  assert.throws(() => validateOrder({ ...validInput, deviceId: undefined, voucher: 'SALE5' }, books), /xác minh mã voucher/);
  assert.throws(() => validateOrder({ ...validInput, items: [{ productId: 21, quantity: 1 }], voucher: 'FREESHIP' }, books), /2 quyển sách/);
  assert.throws(() => validateOrder({ ...validInput, items: [{ productId: 21, quantity: 1 }, { productId: 23, quantity: 1 }], voucher: 'SALE5' }, books), /2 quyển sách/);
});

test('requires listed prices before applying the SALE5 voucher', () => {
  assert.throws(() => validateOrder({
    ...validInput,
    items: [{ productId: 21, quantity: 1 }, { productId: 22, quantity: 1 }],
    voucher: 'SALE5',
  }, books), /tất cả sản phẩm trong đơn có giá/);
});

test('marks order total unknown when any product needs a price quote', () => {
  const order = validateOrder({ ...validInput, items: [{ productId: 22, quantity: 1 }] }, books);

  assert.equal(order.items[0].unitPrice, null);
  assert.equal(order.shippingFee, 20000);
  assert.equal(order.total, null);
});

test('reports a previously redeemed device voucher from the order sheet', async () => {
  const server = await createApp({
    catalog: { get: async () => ({ available: true, books }) },
    orderSheetUrl: 'https://example.com/orders',
    orderToken: 'test-token',
    fetcher: async () => new Response(JSON.stringify({ ok: false, code: 'VOUCHER_ALREADY_USED' })),
    store: { close() {} },
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validInput, voucher: 'SALE5' }),
    });

    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {
      error: 'Voucher đã được sử dụng.',
      code: 'VOUCHER_ALREADY_USED',
    });
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
