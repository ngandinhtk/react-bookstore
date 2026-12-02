import test from 'node:test';
import assert from 'node:assert/strict';
import { createBlobsCacheStorage, createNetlifyDiscussionStore } from './netlify-store.js';

test('Netlify storage adapters defer platform configuration until storage is used', () => {
  assert.doesNotThrow(() => createNetlifyDiscussionStore());
  assert.doesNotThrow(() => createBlobsCacheStorage());
});

test('Netlify discussion storage scopes posts and flattens nested replies', async () => {
  const rows = [];
  const database = {
    async sql(parts, ...values) {
      const query = parts.join('?').replace(/\s+/g, ' ').trim();
      if (query.startsWith('SELECT id, book_id, name, body, spoiler, parent_id, created_at')) {
        return rows.filter(row => row.book_id === values[0]);
      }
      if (query.startsWith('SELECT id, book_id, parent_id')) {
        return rows.filter(row => row.id === values[0]);
      }
      if (query.startsWith('INSERT INTO posts')) {
        const [id, book_id, name, body, spoiler, parent_id, created_at] = values;
        rows.push({ id, book_id, name, body, spoiler, parent_id, created_at });
        return [];
      }
      throw new Error(`Unexpected SQL: ${query}`);
    },
  };
  const store = createNetlifyDiscussionStore(database);
  const post = await store.add(3, { name: ' Lan ', body: 'Một bài viết.', spoiler: false });
  const reply = await store.add(3, { name: 'Minh', body: 'Một câu trả lời.', spoiler: true, parentId: post.id });
  const nested = await store.add(3, { name: 'An', body: 'Trả lời tiếp.', spoiler: false, parentId: reply.id });

  assert.equal(reply.parentId, post.id);
  assert.equal(nested.parentId, post.id);
  assert.equal((await store.list(3)).length, 3);
  assert.deepEqual(await store.list(4), []);
  await assert.rejects(
    store.add(4, { name: 'An', body: 'Sai sách.', spoiler: false, parentId: post.id }),
    /Không tìm thấy bài thảo luận/,
  );
});

test('Netlify AI cache storage reads and writes JSON through Blobs', async () => {
  let stored;
  const store = {
    async get(key, options) {
      assert.equal(key, 'enrichment-cache');
      assert.deepEqual(options, { type: 'json' });
      return stored ?? null;
    },
    async setJSON(key, value) {
      assert.equal(key, 'enrichment-cache');
      stored = value;
    },
  };
  const cacheStorage = createBlobsCacheStorage(store);

  assert.deepEqual(await cacheStorage.load(), {});
  const cache = { 'book-1': { description: 'Description', category: 'Fiction' } };
  await cacheStorage.save(cache);
  assert.deepEqual(await cacheStorage.load(), cache);
});
