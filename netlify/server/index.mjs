import { createApp } from '../../server.js';
import { createNetlifyDiscussionStore, createBlobsCacheStorage } from './data/netlify-stores.js';

// On Netlify the filesystem is read-only, so persistent data goes to Netlify Database and Netlify Blobs.
export default await createApp({
  store: createNetlifyDiscussionStore(),
  aiCacheStorage: createBlobsCacheStorage(),
}); // don't call listen(); Netlify handles the port
