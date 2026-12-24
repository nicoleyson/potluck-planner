// Shared storage: a Firebase Realtime Database, with anonymous sign-in so each
// device gets an id. The rules in database.rules.json decide who may write what:
// guests can change only their own dishes, and only hosts can change the event.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getDatabase, ref, onValue, set, update, push, remove, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';

const ROOT = 'potluck';

const randomKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

export async function createStore(config, onChange) {
  const app = initializeApp(config);
  const { user } = await signInAnonymously(getAuth(app));
  const uid = user.uid;
  const db = getDatabase(app);
  const at = (path) => ref(db, `${ROOT}/${path}`);

  const state = { event: null, dishes: {}, isHost: false, uid };
  const loaded = { event: false, dishes: false };
  const emit = () => {
    if (loaded.event && loaded.dishes) onChange({ ...state });
  };

  onValue(at('event'), (snap) => {
    state.event = snap.val();
    loaded.event = true;
    emit();
  });
  onValue(at('dishes'), (snap) => {
    state.dishes = snap.val() || {};
    loaded.dishes = true;
    emit();
  });
  onValue(at(`hosts/${uid}`), (snap) => {
    state.isHost = snap.exists();
    emit();
  });

  return {
    // First person to set the potluck up becomes its host.
    async claimHost() {
      const key = randomKey();
      try {
        await set(at('private/hostKey'), key);
      } catch {
        throw new Error('already-claimed');
      }
      await set(at(`hosts/${uid}`), key);
      return key;
    },
    // Opening the host link on a new device registers that device as a host.
    async becomeHost(key) {
      try {
        await set(at(`hosts/${uid}`), key);
        return true;
      } catch {
        return false;
      }
    },
    saveEvent(event) {
      return set(at('event'), event);
    },
    addDish(dish) {
      return set(push(at('dishes')), { ...dish, uid, ts: serverTimestamp() });
    },
    updateDish(id, dish) {
      return update(at(`dishes/${id}`), dish);
    },
    removeDish(id) {
      return remove(at(`dishes/${id}`));
    },
  };
}
