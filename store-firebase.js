// Shared storage: a Firebase Realtime Database with Google sign-in.
// database.rules.json decides who may read and write what.

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithPopup, signOut, GoogleAuthProvider,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getDatabase, ref, onValue, get, set, update, push, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';

// Only real Google profile photos are ever shown, never arbitrary links.
const PHOTO = /^https:\/\/lh3\.googleusercontent\.com\/[-\w./=~%]+$/;

// Resolves to { signIn } when nobody is signed in yet, otherwise { account, db }.
export async function connect(config) {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const user = await new Promise((resolve) => {
    const stop = onAuthStateChanged(auth, (u) => { stop(); resolve(u); });
  });

  if (!user || user.isAnonymous) {
    return { signIn: () => signInWithPopup(auth, new GoogleAuthProvider()) };
  }

  const database = getDatabase(app);
  const at = (path) => ref(database, path);
  const photo = user.photoURL || '';

  return {
    account: {
      uid: user.uid,
      name: user.displayName || '',
      photo: photo.length <= 300 && PHOTO.test(photo) ? photo : '',
      email: user.email || '',
      // Hosts are listed by email in the database (see README). The rules enforce
      // this; asking here only lets the page explain it up front.
      async canHost() {
        const key = (user.email || '').toLowerCase().replaceAll('.', ',');
        try {
          return (await get(at(`hosts/${key}`))).val() === true;
        } catch {
          return false;
        }
      },
      signOut: () => signOut(auth),
    },
    db: {
      watch(path, cb, onError) {
        onValue(at(path), (snap) => cb(snap.val()), (err) => onError?.(err));
      },
      set: (path, value) => set(at(path), value),
      update: (path, value) => update(at(path), value),
      add: (path, value) => set(push(at(path)), value),
      stamp: () => serverTimestamp(),
    },
  };
}
