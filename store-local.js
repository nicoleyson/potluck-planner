// Demo storage: no sign-in, and everything lives in this browser only.
// Same interface as store-firebase.js so the page doesn't care which is in use.

const KEY = 'potluck-demo';

const randomId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export async function connect() {
  let uid = localStorage.getItem(`${KEY}-uid`);
  if (!uid) {
    uid = `demo-${randomId()}`;
    localStorage.setItem(`${KEY}-uid`, uid);
  }

  const load = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  };
  const get = (path) => path.split('/').reduce((node, key) => node?.[key], load());
  const watchers = [];
  const notify = () => watchers.forEach(([path, cb]) => cb(get(path) ?? null));

  const write = (path, value, merge) => {
    const data = load();
    const keys = path.split('/');
    let node = data;
    for (const key of keys.slice(0, -1)) node = node[key] ??= {};
    const last = keys.at(-1);
    if (value === null) delete node[last];
    else if (merge) {
      // Like the real database, a null inside an update deletes that key.
      node[last] = Object.fromEntries(
        Object.entries({ ...node[last], ...value }).filter(([, v]) => v !== null));
    }
    else node[last] = value;
    localStorage.setItem(KEY, JSON.stringify(data));
    notify();
  };

  window.addEventListener('storage', (e) => e.key === KEY && notify());

  return {
    account: {
      uid,
      name: localStorage.getItem(`${KEY}-name`) || 'Alex',
      photo: '',
      email: '',
      canHost: async () => true,
      signOut: null,
    },
    db: {
      watch(path, cb) {
        watchers.push([path, cb]);
        queueMicrotask(() => cb(get(path) ?? null));
      },
      async set(path, value) { write(path, value, false); },
      async update(path, value) { write(path, value, true); },
      async add(path, value) { write(`${path}/${randomId()}`, value, false); },
      stamp: () => Date.now(),
    },
  };
}
