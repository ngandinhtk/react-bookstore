import { createApp } from '../../server.js';
import { createNetlifyDiscussionStore } from './data/netlify-store.js';

// On Netlify the filesystem is read-only, so discussion data is stored in Netlify Database.
export default await createApp({
  store: createNetlifyDiscussionStore(),
}); // don't call listen(); Netlify handles the port
