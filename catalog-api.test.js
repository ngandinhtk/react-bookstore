import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './server.js';

test('serves sheet descriptions unchanged without AI calls or sheet writebacks', async () => {
  const originalFetch = globalThis.fetch;
  let aiCalls = 0;
  let sheetWrites = 0;
  globalThis.fetch = async () => {
    aiCalls += 1;
    throw new Error('Unexpected AI request.');
  };

  const server = await createApp({
    catalog: {
      get: async () => ({
        available: true,
        books: [{
          id: 21,
          sheetRow: 2,
          title: 'Book One',
          category: 'Chưa phân loại',
          description: 'Nội dung sách đang được cập nhật.',
        }],
      }),
    },
    orderSheetUrl: 'https://example.com/orders',
    orderToken: 'test-token',
    fetcher: async () => {
      sheetWrites += 1;
      return new Response(JSON.stringify({ ok: true }));
    },
    store: { close() {} },
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

  try {
    const response = await originalFetch(`http://127.0.0.1:${server.address().port}/api/books`);
    const result = await response.json();

    assert.equal(response.status, 200);
    assert.equal(result.books[0].category, 'Chưa phân loại');
    assert.equal(result.books[0].description, 'Nội dung sách đang được cập nhật.');
    assert.equal(aiCalls, 0);
    assert.equal(sheetWrites, 0);
  } finally {
    await new Promise(resolve => server.close(resolve));
    globalThis.fetch = originalFetch;
  }
});
