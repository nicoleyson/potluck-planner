// Preview storage: everything lives in this browser only.
// Same interface as store-firebase.js so the page doesn't care which is in use.

const KEY = 'potluck-preview';

const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

export async function createStore(_config, onChange) {
  let uid = localStorage.getItem(`${KEY}-uid`);
  if (!uid) {
    uid = randomId();
    localStorage.setItem(`${KEY}-uid`, uid);
  }

  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  };

  const emit = () => {
    const data = read();
    onChange({
      event: data.event || null,
      dishes: data.dishes || {},
      isHost: Boolean(data.hostKey) && localStorage.getItem(`${KEY}-host`) === data.hostKey,
      uid,
    });
  };

  const write = (change) => {
    const data = read();
    change(data);
    localStorage.setItem(KEY, JSON.stringify(data));
    emit();
  };

  window.addEventListener('storage', emit);
  queueMicrotask(emit);

  return {
    async claimHost() {
      if (read().hostKey) throw new Error('already-claimed');
      const key = randomId();
      localStorage.setItem(`${KEY}-host`, key);
      write((d) => { d.hostKey = key; });
      return key;
    },
    async becomeHost(key) {
      if (read().hostKey !== key) return false;
      localStorage.setItem(`${KEY}-host`, key);
      emit();
      return true;
    },
    async saveEvent(event) {
      write((d) => { d.event = event; });
    },
    async addDish(dish) {
      write((d) => {
        d.dishes = d.dishes || {};
        d.dishes[randomId()] = { ...dish, uid, ts: Date.now() };
      });
    },
    async updateDish(id, dish) {
      write((d) => { Object.assign(d.dishes[id], dish); });
    },
    async removeDish(id) {
      write((d) => { delete d.dishes[id]; });
    },
  };
}
