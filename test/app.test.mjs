// Offline tests: loads the real source through Vite and renders it server-side.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { createRouter, createMemoryHistory } from 'vue-router';

let vite;
before(async () => {
  vite = await createServer({
    root: fileURLToPath(new URL('..', import.meta.url)),
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'silent',
  });
});
after(() => vite.close());

// Fresh copy of the store for every test.
async function load() {
  vite.moduleGraph.invalidateAll();
  const { store } = await vite.ssrLoadModule('/src/stores/index.js');
  return store;
}

async function render(path, store) {
  // The app router needs a browser, so reuse its routes with in-memory history.
  globalThis.location = { pathname: '/', search: '', hash: '', host: 'localhost', protocol: 'http:' };
  globalThis.history = { state: null, length: 1, replaceState() {}, pushState() {} };
  globalThis.window = { history: globalThis.history, location: globalThis.location, addEventListener() {}, removeEventListener() {} };
  const { default: appRouter } = await vite.ssrLoadModule('/src/router/index.js');
  delete globalThis.window;
  const router = createRouter({ history: createMemoryHistory(), routes: appRouter.options.routes });
  const { default: App } = await vite.ssrLoadModule('/src/App.vue');
  const app = createSSRApp(App);
  app.config.warnHandler = () => {};
  app.use(router).use(store);
  router.push(path);
  await router.isReady();
  const context = {};
  const html = await renderToString(app, context);
  return html + Object.values(context.teleports || {}).join('');
}

async function actions() {
  return (await vite.ssrLoadModule('/src/components/Actions.vue')).default.methods;
}
const click = { stopPropagation() {} };

test('archive page shows archived emails, not the inbox', async () => {
  const store = await load();
  store.commit('archiveEmail', 1);
  const html = await render('/archive', store);
  assert.match(html, />Archive<\/h1>/);
  assert.match(html, /John Doe/);
  assert.doesNotMatch(html, /Jane Doe/);
});

test('opening an inbox email shows its content', async () => {
  const html = await render('/inbox/email/2', await load());
  assert.match(html, /Jane Doe/);
});

test('opening an archived email shows it with an Unarchive button', async () => {
  const store = await load();
  store.commit('archiveEmail', 3);
  const html = await render('/archived/email/3', store);
  assert.match(html, /John Smith/);
  assert.match(html, /Unarchive/);
});

test('Unarchive moves an email back to the inbox', async () => {
  const store = await load();
  const { toggleArchive } = await actions();
  store.commit('archiveEmail', 1);
  toggleArchive.call({ $store: store, isArchived: true }, click, 1);
  assert.equal(store.state.archivedEmails.length, 0);
  assert.equal(store.state.emails.filter((e) => e?.id === 1).length, 1);
});

test('"Mark as unread" marks a read email unread again', async () => {
  const store = await load();
  const { toggleReadStatus } = await actions();
  store.commit('markAsRead', 1);
  toggleReadStatus.call({ $store: store, emailUnread: false }, click, 1);
  assert.equal(store.getters.getEmailById(1).unread, true);
});

test('archiving a selected email clears its selection', async () => {
  const store = await load();
  store.commit('selectEmail', 1);
  store.commit('archiveEmail', 1);
  assert.equal(store.state.selectedEmails.size, 0);
  assert.equal(store.state.archivedEmails[0].selected, false);
});

test('archived emails can be selected and marked as read', async () => {
  const store = await load();
  store.commit('archiveEmail', 1);
  store.commit('selectEmail', 1);
  store.commit('markAsRead', 1);
  assert.equal(store.state.archivedEmails[0].unread, false);
  assert.equal(store.state.selectedEmails.size, 1);
});

test('select all only selects the list being viewed', async () => {
  const store = await load();
  store.commit('archiveEmail', 1);
  store.commit('selectAll', store.state.archivedEmails);
  assert.deepEqual([...store.state.selectedEmails], [1]);
});

// Without this the panel renders below the full-height sidebar, out of view.
test('email detail panel is pinned to the viewport', () => {
  const sfc = readFileSync(new URL('../src/views/EmailView.vue', import.meta.url), 'utf8');
  assert.match(sfc, /\.email-detail-view \{[^}]*position: fixed;/);
});
