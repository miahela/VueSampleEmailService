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

async function component(name) {
  return (await vite.ssrLoadModule(`/src/components/${name}.vue`)).default;
}
async function actions() {
  return (await component('Actions')).methods;
}
const click = { stopPropagation() {} };
const press = (key, target = { tagName: 'BODY' }, extra = {}) => ({ ...click, key, target, ...extra });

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

test('marking a selection flips to unread once everything in it is read', async () => {
  const store = await load();
  const { toggleReadStatus } = await actions();
  const { selectionUnread } = (await component('EmailList')).computed;
  const toggle = () => toggleReadStatus.call({
    $store: store,
    selectedEmails: store.state.selectedEmails,
    emailUnread: selectionUnread.call({ filteredEmails: store.state.emails }),
  }, click, null);
  store.commit('markAsRead', 1);
  store.commit('selectEmail', 1);
  store.commit('selectEmail', 2);
  toggle();
  assert.deepEqual(store.state.emails.map((e) => e.unread), [false, false, true]);
  toggle();
  assert.deepEqual(store.state.emails.map((e) => e.unread), [true, true, true]);
});

test('shortcuts ignore typing, browser shortcuts and held keys', async () => {
  const { shortcutKey } = await vite.ssrLoadModule('/src/shortcuts.js');
  assert.equal(shortcutKey(press('a')), 'a');
  assert.equal(shortcutKey(press('A')), 'a');
  assert.equal(shortcutKey(press('a', { tagName: 'INPUT', type: 'checkbox' })), 'a');
  assert.equal(shortcutKey(press('a', { tagName: 'INPUT', type: 'text' })), null);
  assert.equal(shortcutKey(press('a', { tagName: 'TEXTAREA' })), null);
  assert.equal(shortcutKey(press('a', { tagName: 'SELECT' })), null);
  assert.equal(shortcutKey(press('a', { tagName: 'DIV', isContentEditable: true })), null);
  assert.equal(shortcutKey(press('r', undefined, { ctrlKey: true })), null);
  assert.equal(shortcutKey(press('r', undefined, { metaKey: true })), null);
  assert.equal(shortcutKey(press('a', undefined, { repeat: true })), null);
});

test('a and r act on the open email', async () => {
  const store = await load();
  const { onKeydown, ...methods } = await actions();
  const panel = { ...methods, $store: store, emailId: 2, isArchived: false, emailUnread: true };
  onKeydown.call(panel, press('r'));
  assert.equal(store.getters.getEmailById(2).unread, false);
  onKeydown.call(panel, press('a'));
  assert.deepEqual(store.state.archivedEmails.map((e) => e.id), [2]);
});

test('a and r act on the selected emails in a list', async () => {
  const store = await load();
  const { onKeydown, ...methods } = await actions();
  const toolbar = {
    ...methods, $store: store, emailId: null, isArchived: false, emailUnread: true,
    get selectedEmails() { return store.state.selectedEmails; },
  };
  onKeydown.call(toolbar, press('a'));
  assert.equal(store.state.archivedEmails.length, 0);
  store.commit('selectEmail', 1);
  store.commit('selectEmail', 3);
  onKeydown.call(toolbar, press('r'));
  onKeydown.call(toolbar, press('a'));
  assert.deepEqual(store.state.archivedEmails.map((e) => [e.id, e.unread]), [[1, false], [3, false]]);
});

test('Esc closes an email back to the list it is in', async () => {
  const { methods, computed } = await component('EmailDetails');
  const visited = [];
  for (const isArchived of [false, true]) {
    const listPath = computed.listPath.call({ isArchived });
    methods.closeOnEscape.call({ listPath, $router: { push: (to) => visited.push(to) } }, press('Escape'));
  }
  assert.deepEqual(visited, ['/inbox', '/archive']);
});

test('key hints only show on the buttons the keys trigger', async () => {
  const store = await load();
  const inbox = await render('/inbox', store);
  assert.equal(inbox.match(/\(a\)/g).length, 1);
  assert.equal(inbox.match(/\(r\)/g).length, 1);
  const email = await render('/inbox/email/1', store);
  assert.match(email, /\(Esc\)/);
  assert.match(email, /\(a\)/);
  assert.match(email, /\(r\)/);
});

// Without this the panel renders below the full-height sidebar, out of view.
test('email detail panel is pinned to the viewport', () => {
  const sfc = readFileSync(new URL('../src/views/EmailView.vue', import.meta.url), 'utf8');
  assert.match(sfc, /\.email-detail-view \{[^}]*position: fixed;/);
});
