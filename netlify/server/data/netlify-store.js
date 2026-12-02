import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { getDatabase } from '@netlify/database';
import { validatePost } from './discussion-store.js';

export function createNetlifyDiscussionStore(database = getDatabase()) {
  const { sql } = database;

  return {
    close() {},
    async list(bookId) {
      const rows = await sql`
        SELECT id, book_id, name, body, spoiler, parent_id, created_at
        FROM posts
        WHERE book_id = ${bookId}
        ORDER BY created_at, seq
      `;
      return rows.map(row => ({
        id: row.id,
        bookId: row.book_id,
        name: row.name,
        body: row.body,
        spoiler: row.spoiler,
        parentId: row.parent_id,
        createdAt: new Date(row.created_at).toISOString(),
      }));
    },
    async add(bookId, input) {
      const post = validatePost(input);
      let parentId = post.parentId;
      if (parentId !== null) {
        const [parent] = await sql`
          SELECT id, book_id, parent_id
          FROM posts
          WHERE id = ${parentId}
        `;
        if (!parent || parent.book_id !== bookId) {
          throw Error('Không tìm thấy bài thảo luận trong sách này.');
        }

        parentId = parent.parent_id || parent.id;
      }

      const createdAt = new Date().toISOString();
      const created = {
        id: randomUUID(),
        bookId,
        name: post.name,
        body: post.body,
        spoiler: post.spoiler,
        parentId,
        createdAt,
      };
      await sql`
        INSERT INTO posts (id, book_id, name, body, spoiler, parent_id, created_at)
        VALUES (${created.id}, ${bookId}, ${created.name}, ${created.body}, ${created.spoiler}, ${parentId}, ${createdAt})
      `;
      return created;
    },
  };
}

export function createBlobsCacheStorage(store = getStore('stillleaf-ai-catalog')) {
  return {
    async load() {
      return await store.get('enrichment-cache', { type: 'json' }) || {};
    },
    async save(cache) {
      await store.setJSON('enrichment-cache', cache);
    },
  };
}